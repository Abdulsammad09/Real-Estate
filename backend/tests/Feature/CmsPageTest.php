<?php

namespace Tests\Feature;

use App\Models\CmsPage;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Services\CmsPageService;
use App\Support\HtmlSanitizer;
use App\Support\TenantCache;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CmsPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_tenants_receive_about_privacy_and_terms_pages(): void
    {
        [$tenant] = $this->agency();

        $slugs = CmsPage::withoutTenant()
            ->where('tenant_id', $tenant->id)
            ->orderBy('sort_order')
            ->pluck('slug')
            ->all();

        $this->assertSame(['about', 'privacy', 'terms'], $slugs);
        $this->assertFalse(
            CmsPage::withoutTenant()->where('tenant_id', $tenant->id)->where('slug', 'contact')->exists()
        );
    }

    public function test_owner_can_list_create_update_and_delete_pages(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/pages', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.slug', 'about');

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/pages', [
                'title' => 'Careers',
                'slug' => 'careers',
                'content' => '<p>Join our team.</p>',
                'show_in_menu' => true,
                'is_published' => true,
            ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.slug', 'careers')
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/pages/{$created}", [
                'title' => 'Join Us',
                'content' => '<p>We are hiring agents.</p><script>alert(1)</script>',
                'show_in_menu' => false,
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Join Us')
            ->assertJsonPath('data.show_in_menu', false);

        $page = CmsPage::withoutTenant()->findOrFail($created);
        $this->assertStringNotContainsString('<script', strtolower((string) $page->content));
        $this->assertStringContainsString('We are hiring agents.', (string) $page->content);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/panel/pages/{$created}", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('message', 'Page deleted.');
    }

    public function test_reserved_slugs_are_rejected(): void
    {
        [$tenant, $owner] = $this->agency();

        foreach (['buy', 'rent', 'properties', 'property', 'panel', 'admin', 'contact', 'plots', 'saved', 'saved-search', 'cities', 'city', 'blog', 'sitemap.xml', 'robots.txt'] as $slug) {
            $this->actingAs($owner, 'sanctum')
                ->postJson('/api/v1/panel/pages', [
                    'title' => 'Reserved '.$slug,
                    'slug' => $slug,
                    'content' => '<p>Nope</p>',
                ], $this->host($tenant))
                ->assertStatus(422)
                ->assertJsonValidationErrors(['slug']);
        }
    }

    public function test_script_tags_are_not_saved(): void
    {
        [$tenant, $owner] = $this->agency();
        $page = CmsPage::withoutTenant()->where('tenant_id', $tenant->id)->where('slug', 'about')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/pages/{$page->id}", [
                'content' => '<p>Safe text</p><script>alert("xss")</script><img src=x onerror=alert(1)><a href="javascript:alert(1)">bad</a>',
            ], $this->host($tenant))
            ->assertOk();

        $page->refresh();
        $this->assertSame('<p>Safe text</p><a>bad</a>', $page->content);
        $this->assertStringNotContainsString('script', strtolower((string) $page->content));
        $this->assertStringNotContainsString('onerror', strtolower((string) $page->content));
        $this->assertStringNotContainsString('javascript:', strtolower((string) $page->content));
    }

    public function test_agent_cannot_manage_pages(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/pages', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/pages', [
                'title' => 'Secret',
                'slug' => 'secret',
            ], $this->host($tenant))
            ->assertForbidden();
    }

    public function test_public_page_read_resolves_the_tenant_host(): void
    {
        [$alpha] = $this->agency('alpha');
        [$beta] = $this->agency('beta');

        $about = CmsPage::withoutTenant()->where('tenant_id', $alpha->id)->where('slug', 'about')->firstOrFail();
        $about->update(['content' => '<p>Alpha about</p>', 'title' => 'About Alpha']);

        $this->getJson('/api/v1/site/pages/about', $this->host($alpha))
            ->assertOk()
            ->assertJsonPath('data.title', 'About Alpha')
            ->assertJsonPath('data.content', '<p>Alpha about</p>')
            ->assertJsonMissingPath('data.tenant_id');

        $this->getJson('/api/v1/site/pages/about', $this->host($beta))
            ->assertOk()
            ->assertJsonPath('data.title', 'About Us')
            ->assertJsonMissingPath('data.tenant_id');

        $this->getJson('/api/v1/site/pages', $this->host($alpha))
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'about');
    }

    public function test_unpublished_pages_are_hidden_from_the_public_site(): void
    {
        [$tenant, $owner] = $this->agency();
        $page = CmsPage::withoutTenant()->where('tenant_id', $tenant->id)->where('slug', 'privacy')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/pages/{$page->id}", [
                'is_published' => false,
                'show_in_menu' => false,
            ], $this->host($tenant))
            ->assertOk();

        $this->getJson('/api/v1/site/pages/privacy', $this->host($tenant))
            ->assertNotFound()
            ->assertJsonPath('message', 'Page not found');

        $this->getJson('/api/v1/site/pages', $this->host($tenant))
            ->assertOk()
            ->assertJsonMissing(['slug' => 'privacy']);
    }

    public function test_page_edit_is_visible_on_the_next_public_read(): void
    {
        [$tenant, $owner] = $this->agency();
        $page = CmsPage::withoutTenant()->where('tenant_id', $tenant->id)->where('slug', 'about')->firstOrFail();

        $this->getJson('/api/v1/site/pages/about', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'About Us');

        $before = TenantCache::version($tenant->id);

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/pages/{$page->id}", [
                'title' => 'About Our Team',
                'content' => '<p>Updated immediately.</p>',
            ], $this->host($tenant))
            ->assertOk();

        $this->assertSame($before + 1, TenantCache::version($tenant->id));

        $this->getJson('/api/v1/site/pages/about', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'About Our Team')
            ->assertJsonPath('data.content', '<p>Updated immediately.</p>');
    }

    public function test_public_pages_require_a_known_tenant_host(): void
    {
        $this->getJson('/api/v1/site/pages/about', ['X-Tenant-Host' => 'missing.localhost'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Website not found');
    }

    public function test_pending_tenant_does_not_serve_cms_pages(): void
    {
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'pendingco',
            'slug' => 'pendingco',
        ]);

        $this->getJson('/api/v1/site/pages/about', $this->host($tenant))
            ->assertNotFound()
            ->assertJsonPath('message', 'Coming soon');
    }

    public function test_owner_of_another_tenant_cannot_read_a_page(): void
    {
        [$alpha] = $this->agency('alpha');
        [$beta, $betaOwner] = $this->agency('beta');
        $page = CmsPage::withoutTenant()->where('tenant_id', $alpha->id)->where('slug', 'about')->firstOrFail();

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/pages/{$page->id}", $this->host($beta))
            ->assertNotFound();
    }

    public function test_sanitizer_keeps_basic_markup_and_drops_unsafe_links(): void
    {
        $clean = HtmlSanitizer::clean('<p>Hello <strong>world</strong></p><a href="https://example.com">ok</a><a href="javascript:alert(1)">no</a>');

        $this->assertStringContainsString('<strong>world</strong>', $clean);
        $this->assertStringContainsString('href="https://example.com"', $clean);
        $this->assertStringNotContainsString('javascript:', $clean);
    }

    public function test_existing_tenant_can_be_seeded_without_duplicates(): void
    {
        [$tenant] = $this->agency();
        app(CmsPageService::class)->seedDefaults($tenant);

        $this->assertSame(3, CmsPage::withoutTenant()->where('tenant_id', $tenant->id)->count());
    }

    private function agency(string $subdomain = 'alpha'): array
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => $subdomain,
            'slug' => $subdomain,
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $plan = Plan::query()->first() ?? Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 5,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
        ]);

        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addMonth(),
        ]);

        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);

        return [$tenant, $owner];
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
