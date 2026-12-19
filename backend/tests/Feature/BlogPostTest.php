<?php

namespace Tests\Feature;

use App\Models\BlogPost;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class BlogPostTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_create_publish_and_list_posts(): void
    {
        [$tenant, $owner] = $this->agency();

        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/blog-posts', [
                'title' => 'Lahore market notes',
                'excerpt' => 'What buyers asked this week.',
                'content' => '<p>Demand is steady.</p><script>alert(1)</script>',
                'is_published' => true,
            ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.slug', 'lahore-market-notes')
            ->assertJsonPath('data.is_published', true)
            ->json('data.id');

        $post = BlogPost::withoutTenant()->findOrFail($id);
        $this->assertStringNotContainsString('<script', strtolower((string) $post->content));
        $this->assertNotNull($post->published_at);

        $this->getJson('/api/v1/site/blog', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'lahore-market-notes')
            ->assertJsonMissingPath('data.0.content');

        $this->getJson('/api/v1/site/blog/lahore-market-notes', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Lahore market notes')
            ->assertJsonPath('data.content', '<p>Demand is steady.</p>');
    }

    public function test_draft_posts_are_hidden_from_the_public_site(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/blog-posts', [
                'title' => 'Hidden draft',
                'content' => '<p>Not yet.</p>',
                'is_published' => false,
            ], $this->host($tenant))
            ->assertCreated();

        $this->getJson('/api/v1/site/blog', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/site/blog/hidden-draft', $this->host($tenant))
            ->assertNotFound()
            ->assertJson(['message' => 'Post not found']);
    }

    public function test_agent_cannot_manage_posts(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/blog-posts', $this->host($tenant))
            ->assertForbidden();
    }

    public function test_posts_are_isolated_between_tenants(): void
    {
        [$tenantA, $ownerA] = $this->agency();
        $this->actingAs($ownerA, 'sanctum')
            ->postJson('/api/v1/panel/blog-posts', [
                'title' => 'Alpha only',
                'content' => '<p>Alpha news.</p>',
                'is_published' => true,
            ], $this->host($tenantA))
            ->assertCreated();

        $tenantB = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
            'name' => 'Beta Estates',
        ]);
        User::factory()->agencyOwner()->create(['tenant_id' => $tenantB->id]);

        $this->getJson('/api/v1/site/blog', $this->host($tenantB))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->getJson('/api/v1/site/blog/alpha-only', $this->host($tenantB))
            ->assertNotFound();
    }

    public function test_published_posts_appear_in_the_sitemap(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/blog-posts', [
                'title' => 'Sitemap post',
                'content' => '<p>Indexed.</p>',
                'is_published' => true,
            ], $this->host($tenant))
            ->assertCreated();

        $paths = collect($this->getJson('/api/v1/site/seo', $this->host($tenant))->assertOk()->json('data.urls'))
            ->pluck('path');

        $this->assertTrue($paths->contains('/blog'));
        $this->assertTrue($paths->contains('/blog/sitemap-post'));
    }

    public function test_owner_can_update_and_delete_a_post(): void
    {
        [$tenant, $owner] = $this->agency();
        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/blog-posts', [
                'title' => 'Old title',
                'content' => '<p>Old.</p>',
                'is_published' => true,
            ], $this->host($tenant))
            ->assertCreated()
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/blog-posts/{$id}", [
                'title' => 'New title',
                'slug' => 'new-title',
                'content' => '<p>Updated.</p>',
                'is_published' => false,
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'New title')
            ->assertJsonPath('data.is_published', false);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/panel/blog-posts/{$id}", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('message', 'Post deleted.');
    }

    private function agency(): array
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
            'name' => 'Alpha Estates',
        ]);

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter-alpha',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 30,
            'max_agents' => 5,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => true,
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
