<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnalyticsSettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_save_analytics_and_search_console_ids(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Estates',
                'google_analytics_id' => 'G-TEST1234',
                'google_site_verification' => 'verify-token-123',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.google_analytics_id', 'G-TEST1234')
            ->assertJsonPath('data.google_site_verification', 'verify-token-123');

        $this->getJson('/api/v1/site/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.google_analytics_id', 'G-TEST1234')
            ->assertJsonPath('data.google_site_verification', 'verify-token-123');

        $this->getJson('/api/v1/site/seo', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.settings.google_site_verification', 'verify-token-123');
    }

    public function test_invalid_analytics_id_is_rejected(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Estates',
                'google_analytics_id' => 'UA-123',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['google_analytics_id']);
    }

    public function test_agent_cannot_update_analytics_settings(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Estates',
                'google_analytics_id' => 'G-TEST1234',
            ], $this->host($tenant))
            ->assertForbidden();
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
