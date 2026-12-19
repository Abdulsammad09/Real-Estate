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

class PublicSiteTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_agent_profile_includes_contact_fields(): void
    {
        [$tenant, $owner] = $this->agency();
        $owner->forceFill([
            'slug' => 'ayesha-khan',
            'whatsapp' => '923001112233',
            'city' => 'Lahore',
            'bio' => 'Ayesha helps families buy and sell houses.',
            'years_experience' => 9,
            'phone' => '+92 300 1112233',
        ])->save();

        $this->getJson('/api/v1/site/agents', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'ayesha-khan')
            ->assertJsonPath('data.0.city', 'Lahore')
            ->assertJsonPath('data.0.years_experience', 9)
            ->assertJsonPath('data.0.whatsapp', '923001112233');
    }

    public function test_active_tenant_returns_settings_and_home_payload(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->publish($tenant, $owner, ['title' => 'Featured Villa', 'is_featured' => true]);
        $this->publish($tenant, $owner, ['title' => 'Latest House']);

        $this->getJson('/api/v1/site/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', false)
            ->assertJsonPath('data.name', $tenant->name)
            ->assertJsonPath('data.menu_pages', [])
            ->assertJsonMissingPath('data.tenant_id');

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', false)
            ->assertJsonCount(1, 'data.featured')
            ->assertJsonPath('data.featured.0.title', 'Featured Villa')
            ->assertJsonCount(2, 'data.latest');
    }

    public function test_home_featured_listings_are_the_eight_newest(): void
    {
        [$tenant, $owner] = $this->agency();

        for ($i = 1; $i <= 9; $i++) {
            $this->publish($tenant, $owner, [
                'title' => 'Featured '.$i,
                'is_featured' => true,
            ]);
        }

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(8, 'data.featured')
            ->assertJsonPath('data.featured.0.title', 'Featured 9')
            ->assertJsonPath('data.featured.7.title', 'Featured 2');
    }

    public function test_search_can_filter_plot_listings(): void
    {
        [$tenant, $owner] = $this->agency();
        $plot = PropertyType::query()->where('slug', 'plot')->firstOrFail();
        $this->publish($tenant, $owner, ['title' => 'Family House']);
        $plotId = $this->publish($tenant, $owner, [
            'title' => 'Corner Plot',
            'property_type_id' => $plot->id,
            'area_value' => 250,
            'area_unit' => 'sqyd',
            'bedrooms' => null,
            'plot_length' => 50,
            'plot_width' => 45,
            'is_corner_plot' => true,
            'has_boundary_wall' => false,
        ]);

        $this->getJson('/api/v1/site/properties?category=plot', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Corner Plot')
            ->assertJsonPath('data.0.is_corner_plot', true)
            ->assertJsonPath('data.0.plot_length', 50);

        $slug = Property::query()->withoutTenant()->findOrFail($plotId)->slug;
        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.has_boundary_wall', false)
            ->assertJsonPath('data.plot_width', 45);

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.plots.0.title', 'Corner Plot');
    }

    public function test_search_returns_published_listings_only(): void
    {
        [$tenant, $owner] = $this->agency();
        $published = $this->publish($tenant, $owner, ['title' => 'Public House']);
        $draft = $this->draft($tenant, $owner, ['title' => 'Hidden Draft']);
        $sold = $this->publish($tenant, $owner, ['title' => 'Sold House']);
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$sold}/status", ['status' => 'sold'], $this->host($tenant))
            ->assertOk();

        $this->getJson('/api/v1/site/properties', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published)
            ->assertJsonMissing(['id' => $draft])
            ->assertJsonMissing(['title' => 'Sold House'])
            ->assertJsonMissingPath('data.0.tenant_id');
    }

    public function test_search_filters_convert_area_to_square_feet(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->publish($tenant, $owner, [
            'title' => 'Ten Marla',
            'area_value' => 10,
            'area_unit' => 'marla',
        ]);
        $this->publish($tenant, $owner, [
            'title' => 'Five Marla',
            'area_value' => 5,
            'area_unit' => 'marla',
        ]);

        $this->getJson('/api/v1/site/properties?min_area=10&area_unit=marla', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Ten Marla')
            ->assertJsonPath('data.0.area_sqft', 2250);
    }

    public function test_detail_allows_published_sold_and_rented(): void
    {
        [$tenant, $owner] = $this->agency();
        $published = $this->publish($tenant, $owner, ['title' => 'Open House']);
        $sold = $this->publish($tenant, $owner, ['title' => 'Closed Sale']);
        $rented = $this->publish($tenant, $owner, ['title' => 'Closed Rent', 'purpose' => 'rent']);
        $draft = $this->draft($tenant, $owner, ['title' => 'Secret Draft']);
        $archived = $this->publish($tenant, $owner, ['title' => 'Old Archive']);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$sold}/status", ['status' => 'sold'], $this->host($tenant))
            ->assertOk();
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$rented}/status", ['status' => 'rented'], $this->host($tenant))
            ->assertOk();
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$archived}/status", ['status' => 'archived'], $this->host($tenant))
            ->assertOk();

        $publishedSlug = Property::query()->withoutTenant()->findOrFail($published)->slug;
        $soldSlug = Property::query()->withoutTenant()->findOrFail($sold)->slug;
        $rentedSlug = Property::query()->withoutTenant()->findOrFail($rented)->slug;
        $draftSlug = Property::query()->withoutTenant()->findOrFail($draft)->slug;
        $archivedSlug = Property::query()->withoutTenant()->findOrFail($archived)->slug;

        $this->getJson('/api/v1/site/properties/'.$publishedSlug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.inquiry_enabled', true)
            ->assertJsonPath('data.floor_number', 2)
            ->assertJsonMissingPath('data.tenant_id');

        $this->getJson('/api/v1/site/properties/'.$soldSlug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'sold')
            ->assertJsonPath('data.inquiry_enabled', false);

        $this->getJson('/api/v1/site/properties/'.$rentedSlug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'rented')
            ->assertJsonPath('data.inquiry_enabled', false);

        $this->getJson('/api/v1/site/properties/'.$draftSlug, $this->host($tenant))
            ->assertNotFound();
        $this->getJson('/api/v1/site/properties/'.$archivedSlug, $this->host($tenant))
            ->assertNotFound();
    }

    public function test_detail_counts_a_view_once_per_ip_window(): void
    {
        [$tenant, $owner] = $this->agency();
        $id = $this->publish($tenant, $owner, ['title' => 'Viewed House']);
        $slug = Property::query()->withoutTenant()->findOrFail($id)->slug;

        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.views_count', 1);

        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.views_count', 1);
    }

    public function test_unknown_host_returns_not_found(): void
    {
        $this->getJson('/api/v1/site/settings', [
            'X-Tenant-Host' => 'missing.localhost',
        ])
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found']);
    }

    public function test_pending_tenant_public_payload_is_coming_soon(): void
    {
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'pendingco',
            'slug' => 'pendingco',
            'name' => 'Pending Homes',
        ]);

        $this->getJson('/api/v1/site/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', true)
            ->assertJsonPath('message', 'Coming soon')
            ->assertJsonPath('robots', 'noindex')
            ->assertJsonPath('data.name', 'Pending Homes');

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('coming_soon', true)
            ->assertJsonPath('message', 'Coming soon');

        $this->getJson('/api/v1/site/properties', $this->host($tenant))
            ->assertNotFound()
            ->assertJson(['message' => 'Coming soon']);
    }

    public function test_unavailable_tenants_return_503(): void
    {
        foreach (['suspended', 'expired', 'cancelled'] as $status) {
            $tenant = Tenant::factory()->create([
                'subdomain' => $status.'co',
                'slug' => $status.'co',
                'status' => $status,
            ]);

            $this->getJson('/api/v1/site/settings', $this->host($tenant))
                ->assertStatus(503)
                ->assertJson(['message' => 'This website is currently unavailable']);
        }
    }

    public function test_tenant_a_cannot_see_tenant_b_listings(): void
    {
        [$tenantA, $ownerA] = $this->agency();
        $this->publish($tenantA, $ownerA, ['title' => 'Alpha Only']);

        $tenantB = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
        ]);
        User::factory()->agencyOwner()->create(['tenant_id' => $tenantB->id]);

        $this->getJson('/api/v1/site/properties', $this->host($tenantB))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $slug = Property::query()->withoutTenant()->where('title', 'Alpha Only')->value('slug');
        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenantB))
            ->assertNotFound();
    }

    public function test_similar_listings_fill_a_row_from_the_same_city_and_purpose(): void
    {
        [$tenant, $owner] = $this->agency();
        $houseId = $this->publish($tenant, $owner, ['title' => 'Canal House']);
        $otherType = PropertyType::query()->where('slug', '!=', 'house')->where('is_active', true)->firstOrFail();
        $this->publish($tenant, $owner, ['title' => 'City Listing One', 'property_type_id' => $otherType->id]);
        $this->publish($tenant, $owner, ['title' => 'City Listing Two', 'property_type_id' => $otherType->id]);
        $this->publish($tenant, $owner, ['title' => 'City Listing Three', 'property_type_id' => $otherType->id]);

        $slug = Property::query()->withoutTenant()->findOrFail($houseId)->slug;

        $this->getJson('/api/v1/site/properties/'.$slug.'/similar', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.title', 'City Listing Three');
    }

    public function test_property_video_url_must_be_youtube(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload([
                'video_url' => 'https://vimeo.com/123456',
            ]), $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['video_url']);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload([
                'title' => 'YouTube House',
                'video_url' => 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
            ]), $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.video_url', 'https://www.youtube.com/watch?v=dQw4w9WgXcQ');
    }

    private function publish(Tenant $tenant, User $owner, array $overrides = []): int
    {
        $id = $this->draft($tenant, $owner, $overrides);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        if (! empty($overrides['is_featured'])) {
            $property = Property::query()->withoutTenant()->findOrFail($id);
            if (! $property->is_featured) {
                $this->actingAs($owner, 'sanctum')
                    ->patchJson("/api/v1/panel/properties/{$id}/featured", [], $this->host($tenant))
                    ->assertOk();
            }
        }

        return $id;
    }

    private function draft(Tenant $tenant, User $owner, array $overrides = []): int
    {
        return $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function agency(): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
            'name' => 'Alpha Estates',
        ]);

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 30,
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
            'floor_number' => 2,
            'status' => 'draft',
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
