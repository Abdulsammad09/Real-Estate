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

class PermissionTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_manage_another_agents_listing(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = $this->agent($tenant);
        $propertyId = $this->createProperty($tenant, $owner, ['agent_id' => $agent->id, 'title' => 'Agent House']);

        $this->actingAs($owner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}", $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Agent House');

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$propertyId}", ['title' => 'Owner Updated'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Owner Updated');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/agents', $this->host($tenant))
            ->assertOk()
            ->assertJsonFragment(['id' => $agent->id]);
    }

    public function test_agent_cannot_read_or_change_another_agents_listing(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = $this->agent($tenant);
        $other = $this->agent($tenant);
        $propertyId = $this->createProperty($tenant, $owner, ['agent_id' => $other->id]);

        $this->actingAs($agent, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}", $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$propertyId}", ['title' => 'Hijacked'], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$propertyId}/status", ['status' => 'published'], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$propertyId}/featured", [], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson("/api/v1/panel/properties/{$propertyId}/duplicate", [], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->deleteJson("/api/v1/panel/properties/{$propertyId}", [], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}/images", $this->host($tenant))
            ->assertForbidden();
    }

    public function test_agent_can_manage_an_assigned_listing(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = $this->agent($tenant);
        $propertyId = $this->createProperty($tenant, $owner, ['agent_id' => $agent->id, 'title' => 'Assigned House']);

        $this->actingAs($agent, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}", $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Assigned House');

        $this->actingAs($agent, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$propertyId}", ['title' => 'Assigned Updated'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.title', 'Assigned Updated')
            ->assertJsonPath('data.agent_id', $agent->id);
    }

    public function test_agent_cannot_manage_settings_or_the_assignment_roster(): void
    {
        [$tenant] = $this->agency();
        $agent = $this->agent($tenant);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings', ['name' => 'Taken Over'], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', ['subdomain' => 'taken-over'], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain', ['custom_domain' => 'www.taken.pk'], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings/onboarding/complete', [], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/agents', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Other Agent',
                'email' => 'other@alpha.test',
            ], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson("/api/v1/panel/team/{$agent->id}/resend", [], $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->patchJson("/api/v1/panel/team/{$agent->id}/status", ['status' => 'inactive'], $this->host($tenant))
            ->assertForbidden();
    }

    public function test_super_admin_stays_on_admin_routes(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = $this->agent($tenant);
        $admin = User::factory()->superAdmin()->create();
        $this->createProperty($tenant, $owner, ['agent_id' => $agent->id]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/admin/dashboard')
            ->assertOk();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($tenant))
            ->assertOk();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant))
            ->assertOk();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($tenant))
            ->assertOk()
            ->assertJsonFragment(['id' => $agent->id, 'email' => $agent->email]);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/agents', $this->host($tenant))
            ->assertOk()
            ->assertJsonFragment(['id' => $agent->id]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/admin/dashboard')
            ->assertForbidden();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/admin/tenants')
            ->assertForbidden();
    }

    public function test_super_admin_cannot_log_in_on_an_agency_host(): void
    {
        Tenant::factory()->create(['subdomain' => 'alpha', 'slug' => 'alpha']);
        User::factory()->superAdmin()->create([
            'email' => 'admin@example.com',
        ]);

        $this->postJson('/api/v1/auth/login', [
            'email' => 'admin@example.com',
            'password' => 'password',
        ], [
            'X-Tenant-Host' => 'alpha.localhost',
        ])->assertUnprocessable();
    }

    public function test_inactive_member_cannot_use_the_panel(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->inactive()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($tenant))
            ->assertForbidden();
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

    private function agent(Tenant $tenant): User
    {
        return User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);
    }

    private function createProperty(Tenant $tenant, User $owner, array $overrides = []): int
    {
        return (int) $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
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
