<?php

namespace Tests\Feature;

use App\Models\Plan;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SettingsTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_update_profile_and_phone_is_normalized(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Homes',
                'primary_color' => '#1F3A34',
                'secondary_color' => '#8A4B32',
                'phone' => '03001234567',
                'whatsapp' => '+923001234567',
                'email' => 'hello@alpha.test',
                'address' => 'Lahore',
                'about_text' => 'Homes in Lahore.',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.phone', '+923001234567')
            ->assertJsonPath('data.whatsapp', '+923001234567')
            ->assertJsonPath('data.name', 'Alpha Homes')
            ->assertJsonPath('data.heading_font', 'fraunces')
            ->assertJsonPath('data.body_font', 'outfit');
    }

    public function test_owner_can_save_fonts_and_property_types(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->seed(\Database\Seeders\MasterDataSeeder::class);
        $houseId = \App\Models\PropertyType::query()->where('slug', 'house')->value('id');

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Homes',
                'heading_font' => 'playfair-display',
                'body_font' => 'inter',
                'enabled_property_type_ids' => [$houseId],
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.heading_font', 'playfair-display')
            ->assertJsonPath('data.body_font', 'inter')
            ->assertJsonPath('data.enabled_property_type_ids.0', $houseId);

        $this->getJson('/api/v1/site/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.heading_font', 'playfair-display')
            ->assertJsonPath('data.body_font_family', 'Inter');
    }

    public function test_unknown_font_is_rejected(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Homes',
                'heading_font' => 'comic-sans',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['heading_font']);
    }

    public function test_reserved_subdomain_is_rejected(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', [
                'subdomain' => 'admin',
            ], $this->host($tenant))
            ->assertStatus(422);
    }

    public function test_owner_can_change_subdomain(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', [
                'subdomain' => 'alpha-homes',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.subdomain', 'alpha-homes');
    }

    public function test_subdomain_must_be_unique(): void
    {
        [$tenant, $owner] = $this->agency();
        Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $this->actingAs($owner, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', [
                'subdomain' => 'beta',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['subdomain']);
    }

    public function test_custom_domain_is_blocked_when_the_plan_disallows_it(): void
    {
        [$tenant, $owner] = $this->agency(customDomain: false);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain', [
                'custom_domain' => 'www.alphahomes.pk',
            ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonPath('message', 'Your plan does not include a custom domain.');
    }

    public function test_owner_can_request_a_custom_domain_when_the_plan_allows_it(): void
    {
        [$tenant, $owner] = $this->agency(customDomain: true);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain', [
                'custom_domain' => 'www.alphahomes.pk',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.custom_domain_status', 'pending_dns');
    }

    public function test_agent_cannot_open_settings(): void
    {
        [$tenant] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant))
            ->assertForbidden();
    }

    public function test_owner_can_complete_onboarding_and_upload_a_logo(): void
    {
        Storage::fake('public');
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/settings', [
                'name' => 'Alpha Estates',
                'logo' => UploadedFile::fake()->image('logo.png', 200, 200),
            ], [
                ...$this->host($tenant),
                'Accept' => 'application/json',
            ])
            ->assertOk();

        $this->assertNotNull($tenant->fresh()->logo_path);

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/settings/onboarding/complete', [], $this->host($tenant))
            ->assertOk();

        $this->assertNotNull($tenant->fresh()->onboarding_completed_at);
        $this->assertNotNull($this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant->fresh()))
            ->json('data.onboarding_completed_at'));
    }

    public function test_owner_can_view_settings(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.subdomain', 'alpha')
            ->assertJsonPath('data.onboarding_completed_at', null);
    }

    private function agency(bool $customDomain = false): array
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
            'max_agents' => 3,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => $customDomain,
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
