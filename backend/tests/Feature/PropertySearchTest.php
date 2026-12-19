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

class PropertySearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_search_requires_a_tenant_host(): void
    {
        $this->getJson('/api/v1/site/properties', [
            'X-Tenant-Host' => 'missing.localhost',
        ])
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found']);
    }

    public function test_search_returns_published_listings_only(): void
    {
        [$tenant, $owner] = $this->agency();
        $published = $this->publish($tenant, $owner, ['title' => 'Public House']);
        $this->draft($tenant, $owner, ['title' => 'Hidden Draft']);
        $sold = $this->publish($tenant, $owner, ['title' => 'Sold House']);
        $rented = $this->publish($tenant, $owner, ['title' => 'Rented Flat', 'purpose' => 'rent']);
        $archived = $this->publish($tenant, $owner, ['title' => 'Archived House']);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$sold}/status", ['status' => 'sold'], $this->host($tenant))
            ->assertOk();
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$rented}/status", ['status' => 'rented'], $this->host($tenant))
            ->assertOk();
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$archived}/status", ['status' => 'archived'], $this->host($tenant))
            ->assertOk();

        $this->getJson('/api/v1/site/properties', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published)
            ->assertJsonMissing(['title' => 'Hidden Draft'])
            ->assertJsonMissing(['title' => 'Sold House'])
            ->assertJsonMissing(['title' => 'Rented Flat'])
            ->assertJsonMissing(['title' => 'Archived House']);
    }

    public function test_search_filters_by_city_area_type_price_and_bedrooms(): void
    {
        [$tenant, $owner] = $this->agency();
        $lahore = City::query()->where('slug', 'lahore')->firstOrFail();
        $karachi = City::query()->where('slug', 'karachi')->firstOrFail();
        $dha = Area::query()->where('city_id', $lahore->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $gulberg = Area::query()->where('city_id', $lahore->id)->where('slug', 'gulberg')->firstOrFail();
        $clifton = Area::query()->where('city_id', $karachi->id)->where('slug', 'clifton')->firstOrFail();
        $house = PropertyType::query()->where('slug', 'house')->firstOrFail();
        $flat = PropertyType::query()->where('slug', 'flat')->firstOrFail();

        $match = $this->publish($tenant, $owner, [
            'title' => 'Lahore DHA House',
            'property_type_id' => $house->id,
            'city_id' => $lahore->id,
            'area_id' => $dha->id,
            'price' => 25000000,
            'bedrooms' => 5,
        ]);
        $this->publish($tenant, $owner, [
            'title' => 'Gulberg House',
            'property_type_id' => $house->id,
            'city_id' => $lahore->id,
            'area_id' => $gulberg->id,
            'price' => 18000000,
            'bedrooms' => 3,
        ]);
        $this->publish($tenant, $owner, [
            'title' => 'Karachi Flat',
            'property_type_id' => $flat->id,
            'city_id' => $karachi->id,
            'area_id' => $clifton->id,
            'price' => 12000000,
            'bedrooms' => 2,
        ]);

        $this->getJson('/api/v1/site/properties?city='.$lahore->id, $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['title' => 'Karachi Flat']);

        $this->getJson('/api/v1/site/properties?city=lahore&area=dha-phase-6', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $match);

        $this->getJson('/api/v1/site/properties?property_type=flat', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Karachi Flat');

        $this->getJson('/api/v1/site/properties?min_price=20000000&max_price=30000000', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Lahore DHA House');

        $this->getJson('/api/v1/site/properties?bedrooms=4', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Lahore DHA House');
    }

    public function test_area_size_filters_convert_to_square_feet(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->publish($tenant, $owner, [
            'title' => 'Ten Marla',
            'area_value' => 10,
            'area_unit' => 'marla',
        ]);
        $this->publish($tenant, $owner, [
            'title' => 'One Kanal',
            'area_value' => 1,
            'area_unit' => 'kanal',
        ]);
        $this->publish($tenant, $owner, [
            'title' => 'Five Marla',
            'area_value' => 5,
            'area_unit' => 'marla',
        ]);

        $this->getJson('/api/v1/site/properties?min_area=10&area_unit=marla', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonMissing(['title' => 'Five Marla']);

        $this->getJson('/api/v1/site/properties?min_area=1&max_area=1&area_unit=kanal', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'One Kanal')
            ->assertJsonPath('data.0.area_sqft', 4500);
    }

    public function test_tenant_cannot_search_another_agency_listings(): void
    {
        [$tenantA, $ownerA] = $this->agency();
        $this->publish($tenantA, $ownerA, ['title' => 'Alpha Only']);

        $tenantB = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $this->getJson('/api/v1/site/properties', $this->host($tenantB))
            ->assertOk()
            ->assertJsonCount(0, 'data');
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

    private function agency(): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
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
            'status' => 'draft',
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
