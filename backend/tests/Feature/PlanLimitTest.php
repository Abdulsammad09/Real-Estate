<?php

namespace Tests\Feature;

use App\Http\Middleware\EnsureTenantCanWrite;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Support\TenantContext;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Request;
use Tests\TestCase;

class PlanLimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_usage_endpoint_returns_plan_limits(): void
    {
        [$tenant, $owner] = $this->agencyWithPlan(maxAgents: 2);

        User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/plan-usage', [
                'X-Tenant-Host' => $tenant->subdomain.'.localhost',
            ])
            ->assertOk()
            ->assertJsonPath('agents_used', 1)
            ->assertJsonPath('agents_limit', 2)
            ->assertJsonPath('listings_used', 0);
    }

    public function test_expired_tenant_cannot_write(): void
    {
        [$tenant, $owner] = $this->agencyWithPlan();
        $tenant->update(['status' => Tenant::STATUS_EXPIRED]);

        app(TenantContext::class)->set($tenant);

        $request = Request::create('/api/v1/panel/properties', 'POST');
        $request->setUserResolver(fn () => $owner);

        $response = app(EnsureTenantCanWrite::class)->handle(
            $request,
            fn () => response()->json(['ok' => true])
        );

        $this->assertSame(403, $response->getStatusCode());
        $this->assertSame('Your subscription is not active.', $response->getData(true)['message']);
    }

    private function agencyWithPlan(int $maxAgents = 3): array
    {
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
            'max_agents' => $maxAgents,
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

        $owner = User::factory()->agencyOwner()->create([
            'tenant_id' => $tenant->id,
        ]);

        return [$tenant, $owner];
    }
}
