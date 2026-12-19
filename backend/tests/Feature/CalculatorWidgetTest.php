<?php

namespace Tests\Feature;

use App\Models\Lead;
use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class CalculatorWidgetTest extends TestCase
{
    use RefreshDatabase;

    public function test_calculator_widget_inquiry_creates_a_lead(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Sana Malik',
            'phone' => '03007654321',
            'email' => 'sana@example.com',
            'message' => 'Calculator: 5 marla, price PKR 1.5 Crore',
            'source' => 'calculator_widget',
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.source', 'calculator_widget')
            ->assertJsonPath('data.phone', '+923007654321');

        $this->assertTrue(
            Lead::withoutTenant()
                ->where('tenant_id', $tenant->id)
                ->where('source', Lead::SOURCE_CALCULATOR_WIDGET)
                ->exists()
        );
    }

    public function test_unknown_lead_source_is_rejected(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Sana Malik',
            'phone' => '03007654321',
            'source' => 'unknown_widget',
        ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['source']);
    }

    public function test_settings_include_the_embed_script(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.public_site_url', 'http://alpha.localhost:3000')
            ->assertJsonPath(
                'data.embed_script',
                '<script src="http://alpha.localhost:3000/embed/calculator.js" async></script>',
            );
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
