<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PublicLocationTest extends TestCase
{
    use RefreshDatabase;

    public function test_locations_list_cities_and_areas_with_published_listings(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->publish($tenant, $owner, ['title' => 'Lahore House']);

        $this->getJson('/api/v1/site/locations', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.slug', 'lahore')
            ->assertJsonPath('data.0.areas.0.slug', 'dha-phase-6');

        $this->getJson('/api/v1/site/locations/lahore', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.name', 'Lahore')
            ->assertJsonPath('data.areas.0.slug', 'dha-phase-6');

        $this->getJson('/api/v1/site/locations/lahore/dha-phase-6', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.city.slug', 'lahore')
            ->assertJsonPath('data.area.slug', 'dha-phase-6');
    }

    public function test_unknown_city_and_area_return_not_found(): void
    {
        [$tenant] = $this->agency();

        $this->getJson('/api/v1/site/locations/missing-city', $this->host($tenant))
            ->assertNotFound()
            ->assertJson(['message' => 'City not found']);

        $this->getJson('/api/v1/site/locations/lahore/missing-area', $this->host($tenant))
            ->assertNotFound()
            ->assertJson(['message' => 'Area not found']);
    }

    public function test_locations_are_scoped_to_the_current_tenant(): void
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

        $this->getJson('/api/v1/site/locations', $this->host($tenantB))
            ->assertOk()
            ->assertJsonPath('data', []);
    }

    public function test_sitemap_includes_city_and_area_landing_pages(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->publish($tenant, $owner, ['title' => 'Sale House', 'purpose' => 'sale']);

        $paths = collect($this->getJson('/api/v1/site/seo', $this->host($tenant))->assertOk()->json('data.urls'))
            ->pluck('path');

        $this->assertTrue($paths->contains('/cities'));
        $this->assertTrue($paths->contains('/city/lahore'));
        $this->assertTrue($paths->contains('/city/lahore/dha-phase-6'));
    }

    private function publish(Tenant $tenant, User $owner, array $overrides = []): int
    {
        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return $id;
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
