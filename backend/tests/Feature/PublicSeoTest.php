<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicSeoTest extends TestCase
{
    use RefreshDatabase;

    public function test_active_tenant_sitemap_includes_seo_routes_with_results(): void
    {
        [$tenant, $owner] = $this->agency();
        $saleId = $this->publish($tenant, $owner, ['title' => 'Sale House', 'purpose' => 'sale']);
        $this->publish($tenant, $owner, ['title' => 'Rent Flat', 'purpose' => 'rent']);

        $saleSlug = Property::query()->withoutTenant()->findOrFail($saleId)->slug;

        $response = $this->getJson('/api/v1/site/seo', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', false)
            ->assertJsonPath('robots', 'index')
            ->assertJsonPath('canonical_host', 'alpha.localhost')
            ->assertJsonPath('canonical_base_url', 'http://alpha.localhost:3000')
            ->assertJsonPath('data.settings.name', 'Alpha Estates');

        $paths = collect($response->json('data.urls'))->pluck('path');

        $this->assertTrue($paths->contains('/'));
        $this->assertTrue($paths->contains('/properties'));
        $this->assertTrue($paths->contains('/plots'));
        $this->assertTrue($paths->contains('/buy'));
        $this->assertTrue($paths->contains('/rent'));
        $this->assertTrue($paths->contains('/buy/house'));
        $this->assertTrue($paths->contains('/rent/house'));
        $this->assertTrue($paths->contains('/buy/house/dha-phase-6'));
        $this->assertTrue($paths->contains('/rent/house/dha-phase-6'));
        $this->assertTrue($paths->contains('/property/'.$saleSlug));
        $this->assertTrue($paths->contains('/contact'));
        if (\Illuminate\Support\Facades\Schema::hasTable('cms_pages') && class_exists(\App\Models\CmsPage::class)) {
            $about = \App\Models\CmsPage::query()->where('slug', 'about')->first();
            if ($about === null) {
                $about = \App\Models\CmsPage::query()->create([
                    'tenant_id' => $tenant->id,
                    'title' => 'About',
                    'slug' => 'about',
                    'content' => 'About this agency.',
                    'is_published' => true,
                    'show_in_menu' => true,
                    'sort_order' => 1,
                    'meta_title' => 'About',
                    'meta_description' => 'About this agency.',
                ]);
            }
            \App\Support\TenantCache::bump($tenant->id);
            $paths = collect($this->getJson('/api/v1/site/seo', $this->host($tenant))->assertOk()->json('data.urls'))->pluck('path');
            $this->assertTrue($paths->contains('/'.$about->slug));
        }
        $this->assertFalse($paths->contains('/buy/plot'));
        $this->assertFalse($paths->contains('/buy/houses-in-dha'));

        $home = collect($response->json('data.urls'))->firstWhere('path', '/');
        $this->assertSame('http://alpha.localhost:3000/', $home['loc']);
        $this->assertArrayHasKey('share_image_url', $response->json('data.settings'));
    }

    public function test_sitemap_lists_sold_and_rented_detail_pages_only(): void
    {
        [$tenant, $owner] = $this->agency();
        $published = $this->publish($tenant, $owner, ['title' => 'Open House']);
        $sold = $this->publish($tenant, $owner, ['title' => 'Closed Sale']);
        $draft = $this->draft($tenant, $owner, ['title' => 'Hidden Draft']);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$sold}/status", ['status' => 'sold'], $this->host($tenant))
            ->assertOk();

        $publishedSlug = Property::query()->withoutTenant()->findOrFail($published)->slug;
        $soldSlug = Property::query()->withoutTenant()->findOrFail($sold)->slug;
        $draftSlug = Property::query()->withoutTenant()->findOrFail($draft)->slug;

        $paths = collect($this->getJson('/api/v1/site/seo', $this->host($tenant))->assertOk()->json('data.urls'))
            ->pluck('path');

        $this->assertTrue($paths->contains('/property/'.$publishedSlug));
        $this->assertTrue($paths->contains('/property/'.$soldSlug));
        $this->assertFalse($paths->contains('/property/'.$draftSlug));
        $this->assertTrue($paths->contains('/buy'));
        $this->assertFalse($paths->contains('/rent'));
    }

    public function test_verified_custom_domain_is_the_canonical_host(): void
    {
        [$tenant] = $this->agency([
            'custom_domain' => 'www.alpharealty.pk',
            'custom_domain_status' => 'verified',
        ]);

        $this->getJson('/api/v1/site/seo', [
            'X-Tenant-Host' => 'www.alpharealty.pk',
        ])
            ->assertOk()
            ->assertJsonPath('canonical_host', 'www.alpharealty.pk')
            ->assertJsonPath('canonical_base_url', 'https://www.alpharealty.pk')
            ->assertJsonPath('data.urls.0.loc', 'https://www.alpharealty.pk/');

        $this->getJson('/api/v1/site/seo', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('canonical_host', 'www.alpharealty.pk')
            ->assertJsonPath('canonical_base_url', 'https://www.alpharealty.pk');
    }

    public function test_pending_tenant_is_noindex_and_has_an_empty_sitemap(): void
    {
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'pendingco',
            'slug' => 'pendingco',
            'name' => 'Pending Homes',
        ]);

        $this->getJson('/api/v1/site/seo', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', true)
            ->assertJsonPath('robots', 'noindex')
            ->assertJsonPath('data.settings.name', 'Pending Homes')
            ->assertJsonPath('data.urls', []);
    }

    public function test_unknown_host_returns_not_found(): void
    {
        $this->getJson('/api/v1/site/seo', [
            'X-Tenant-Host' => 'missing.localhost',
        ])
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found']);
    }

    public function test_unavailable_tenants_return_503(): void
    {
        $tenant = Tenant::factory()->create([
            'subdomain' => 'suspendedco',
            'slug' => 'suspendedco',
            'status' => Tenant::STATUS_SUSPENDED,
        ]);

        $this->getJson('/api/v1/site/seo', $this->host($tenant))
            ->assertStatus(503)
            ->assertJson(['message' => 'This website is currently unavailable']);
    }

    public function test_tenant_a_sitemap_does_not_include_tenant_b_listings(): void
    {
        [$tenantA, $ownerA] = $this->agency();
        $this->publish($tenantA, $ownerA, ['title' => 'Alpha Only']);

        $tenantB = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
            'name' => 'Beta Estates',
        ]);
        User::factory()->agencyOwner()->create(['tenant_id' => $tenantB->id]);

        $alphaSlug = Property::query()->withoutTenant()->where('title', 'Alpha Only')->value('slug');

        $paths = collect($this->getJson('/api/v1/site/seo', $this->host($tenantB))->assertOk()->json('data.urls'))
            ->pluck('path');

        $this->assertFalse($paths->contains('/property/'.$alphaSlug));
        $this->assertFalse($paths->contains('/buy'));
        $this->assertTrue($paths->contains('/'));
    }

    private function publish(Tenant $tenant, User $owner, array $overrides = []): int
    {
        $id = $this->draft($tenant, $owner, $overrides);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return $id;
    }

    private function draft(Tenant $tenant, User $owner, array $overrides = []): int
    {
        return $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function agency(array $tenantOverrides = []): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create(array_merge([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
            'name' => 'Alpha Estates',
        ], $tenantOverrides));

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter-'.($tenantOverrides['subdomain'] ?? 'alpha'),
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

    private function listingPayload(array $overrides = []): array
    {
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        return array_merge([
            'title' => 'DHA Family House',
            'purpose' => 'sale',
            'property_type_id' => $type->id,
            'city_id' => $city->id,
            'area_id' => $area->id,
            'price' => 25000000,
            'area_value' => 10,
            'area_unit' => 'marla',
            'bedrooms' => 5,
            'status' => 'draft',
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
