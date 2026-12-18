<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminBillingTest extends TestCase
{
    use RefreshDatabase;

    private function admin(): User
    {
        return User::factory()->superAdmin()->create();
    }

    public function test_admin_can_create_a_plan(): void
    {
        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/v1/admin/plans', [
                'name' => 'Starter',
                'slug' => 'starter',
                'price_monthly' => 5000,
                'price_yearly' => 50000,
                'max_listings' => 20,
                'max_agents' => 3,
                'max_images_per_listing' => 10,
                'custom_domain_allowed' => false,
            ])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'starter');
    }

    public function test_manual_activation_makes_the_tenant_active(): void
    {
        $tenant = Tenant::factory()->pending()->create();
        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 3,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
        ]);

        $this->actingAs($this->admin(), 'sanctum')
            ->postJson('/api/v1/admin/subscriptions/activate', [
                'tenant_id' => $tenant->id,
                'plan_id' => $plan->id,
                'amount' => 5000,
                'method' => 'bank_transfer',
                'reference_no' => 'TXN-1',
                'ends_at' => now('Asia/Karachi')->addMonth()->toDateString(),
            ])
            ->assertCreated();

        $this->assertSame(Tenant::STATUS_ACTIVE, $tenant->fresh()->status);
        $this->assertDatabaseHas('subscriptions', [
            'tenant_id' => $tenant->id,
            'status' => Subscription::STATUS_ACTIVE,
        ]);
    }

    public function test_expire_command_marks_tenant_expired(): void
    {
        $tenant = Tenant::factory()->create(['status' => Tenant::STATUS_ACTIVE]);
        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 3,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => false,
        ]);

        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subMonths(2),
            'ends_at' => now()->subDay(),
        ]);

        $this->artisan('subscriptions:expire')->assertSuccessful();

        $this->assertSame(Tenant::STATUS_EXPIRED, $tenant->fresh()->status);
    }

    public function test_agency_user_cannot_open_admin_plans(): void
    {
        $tenant = Tenant::factory()->create();
        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/admin/plans')
            ->assertForbidden();
    }
}
