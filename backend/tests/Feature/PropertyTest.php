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

class PropertyTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_save_a_draft_and_publish_it(): void
    {
        [$tenant, $owner] = $this->agency();
        $payload = $this->listingPayload();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $payload, $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.reference_code', 'PRP-00001')
            ->assertJsonPath('data.area_sqft', 2250)
            ->assertJsonPath('data.floor_number', 1)
            ->assertJsonPath('data.plot_length', null)
            ->assertJsonPath('data.is_corner_plot', null);

        $id = $created->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/plan-usage', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('listings_used', 1);
    }

    public function test_owner_can_save_listing_coordinates(): void
    {
        [$tenant, $owner] = $this->agency();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload([
                'latitude' => 31.4729904,
                'longitude' => 74.4441236,
            ]), $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.latitude', 31.4729904)
            ->assertJsonPath('data.longitude', 74.4441236);

        $id = $created->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$id}", [
                'latitude' => 31.5204,
                'longitude' => 74.3587,
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.latitude', 31.5204)
            ->assertJsonPath('data.longitude', 74.3587);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload([
                'title' => 'Missing longitude',
                'latitude' => 31.5,
            ]), $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['longitude']);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        $slug = Property::query()->withoutTenant()->findOrFail($id)->slug;

        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.latitude', 31.5204)
            ->assertJsonPath('data.longitude', 74.3587);
    }

    public function test_agent_sees_only_own_properties(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);
        $other = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['agent_id' => $agent->id, 'title' => 'Agent House']), $this->host($tenant))
            ->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['agent_id' => $other->id, 'title' => 'Other House']), $this->host($tenant))
            ->assertCreated();

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Agent House');
    }

    public function test_plan_limit_blocks_publishing(): void
    {
        [$tenant, $owner] = $this->agency(maxListings: 1);
        $first = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['title' => 'First']), $this->host($tenant))
            ->json('data.id');
        $second = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['title' => 'Second']), $this->host($tenant))
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$first}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$second}/status", ['status' => 'published'], $this->host($tenant))
            ->assertStatus(422);
    }

    public function test_sale_listing_cannot_be_marked_rented(): void
    {
        [$tenant, $owner] = $this->agency();
        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(), $this->host($tenant))
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'rented'], $this->host($tenant))
            ->assertStatus(422);
    }

    public function test_plot_listing_clears_residential_fields(): void
    {
        [$tenant, $owner] = $this->agency();
        $plot = PropertyType::query()->where('slug', 'plot')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload([
                'property_type_id' => $plot->id,
                'bedrooms' => 4,
                'bathrooms' => 3,
                'floors' => 2,
                'floor_number' => 1,
                'furnished' => 'full',
                'plot_length' => 50,
                'plot_width' => 30,
                'is_corner_plot' => true,
                'has_boundary_wall' => true,
            ]), $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.bedrooms', null)
            ->assertJsonPath('data.floors', null)
            ->assertJsonPath('data.floor_number', null)
            ->assertJsonPath('data.furnished', null)
            ->assertJsonPath('data.plot_length', 50)
            ->assertJsonPath('data.plot_width', 30)
            ->assertJsonPath('data.is_corner_plot', true)
            ->assertJsonPath('data.has_boundary_wall', true);
    }

    public function test_other_tenant_cannot_read_a_property(): void
    {
        [$tenant, $owner] = $this->agency();
        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(), $this->host($tenant))
            ->json('data.id');

        $other = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta', 'status' => Tenant::STATUS_ACTIVE]);
        $otherOwner = User::factory()->agencyOwner()->create(['tenant_id' => $other->id]);

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$id}", $this->host($other))
            ->assertNotFound();
    }

    public function test_super_admin_can_list_properties(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(), $this->host($tenant))
            ->assertCreated();

        $admin = User::factory()->superAdmin()->create();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/properties')
            ->assertOk()
            ->assertJsonPath('data.0.reference_code', 'PRP-00001');
    }

    private function agency(int $maxListings = 20): array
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
            'max_listings' => $maxListings,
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
            'floors' => 2,
            'floor_number' => 1,
            'status' => 'draft',
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
