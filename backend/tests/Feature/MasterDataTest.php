<?php

namespace Tests\Feature;

use App\Models\AreaRequest;
use App\Models\City;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_dropdowns_return_seeded_data(): void
    {
        $this->seed(MasterDataSeeder::class);

        $this->getJson('/api/v1/meta/property-types')
            ->assertOk()
            ->assertJsonFragment(['slug' => 'house']);

        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->getJson("/api/v1/meta/cities/{$city->id}/areas")
            ->assertOk()
            ->assertJsonFragment(['slug' => 'dha-phase-6']);
    }

    public function test_admin_can_add_an_area(): void
    {
        $this->seed(MasterDataSeeder::class);
        $admin = User::factory()->superAdmin()->create();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/areas', [
                'city_id' => $city->id,
                'name' => 'Model Town',
            ])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'model-town');
    }

    public function test_agency_can_request_an_area_and_admin_can_approve_it(): void
    {
        $this->seed(MasterDataSeeder::class);
        $tenant = Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);
        $admin = User::factory()->superAdmin()->create();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/area-requests', [
                'city_id' => $city->id,
                'name' => 'Askari 11',
            ], [
                'X-Tenant-Host' => 'alpha.localhost',
            ])
            ->assertCreated();

        $request = AreaRequest::query()->withoutTenant()->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->patchJson("/api/v1/admin/area-requests/{$request->id}", [
                'status' => 'approved',
            ])
            ->assertOk();

        $this->assertDatabaseHas('areas', [
            'city_id' => $city->id,
            'slug' => 'askari-11',
        ]);
    }

    public function test_duplicate_area_slug_in_the_same_city_is_rejected(): void
    {
        $this->seed(MasterDataSeeder::class);
        $admin = User::factory()->superAdmin()->create();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/admin/areas', [
                'city_id' => $city->id,
                'name' => 'DHA Phase 6',
            ])
            ->assertStatus(422);
    }
}
