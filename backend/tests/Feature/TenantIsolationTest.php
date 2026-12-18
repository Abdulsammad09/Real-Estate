<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class TenantIsolationTest extends TestCase
{
    use RefreshDatabase;

    public function test_agency_cannot_read_or_update_another_agencys_properties(): void
    {
        [$alpha, $alphaOwner, $beta, $betaOwner] = $this->twoAgencies();
        $alphaPropertyId = $this->createProperty($alpha, $alphaOwner, ['title' => 'Alpha Secret Villa']);
        $betaPropertyId = $this->createProperty($beta, $betaOwner, ['title' => 'Beta Secret Villa']);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($beta))
            ->assertOk()
            ->assertJsonMissing(['title' => 'Alpha Secret Villa'])
            ->assertJsonFragment(['title' => 'Beta Secret Villa']);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$alphaPropertyId}", $this->host($beta))
            ->assertNotFound()
            ->assertDontSee('Alpha Secret Villa', false);

        $this->actingAs($betaOwner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$alphaPropertyId}", ['title' => 'Hijacked Villa'], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$alphaPropertyId}/status", ['status' => 'published'], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$alphaPropertyId}/featured", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson("/api/v1/panel/properties/{$alphaPropertyId}/duplicate", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->deleteJson("/api/v1/panel/properties/{$alphaPropertyId}", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$betaPropertyId}", $this->host($alpha))
            ->assertNotFound()
            ->assertDontSee('Beta Secret Villa', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($beta))
            ->assertForbidden()
            ->assertDontSee('Beta Secret Villa', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$alphaPropertyId}", $this->host($beta))
            ->assertNotFound()
            ->assertDontSee('Alpha Secret Villa', false);

        $alphaProperty = Property::query()->withoutTenant()->findOrFail($alphaPropertyId);
        $this->assertSame('Alpha Secret Villa', $alphaProperty->title);
        $this->assertSame(Property::STATUS_DRAFT, $alphaProperty->status);
        $this->assertFalse((bool) $alphaProperty->is_featured);
        $this->assertNull($alphaProperty->deleted_at);
        $this->assertSame(1, Property::query()->withoutTenant()->where('tenant_id', $alpha->id)->count());
        $this->assertSame('Beta Secret Villa', Property::query()->withoutTenant()->findOrFail($betaPropertyId)->title);
    }

    public function test_agency_cannot_read_or_update_another_agencys_leads(): void
    {
        [$alpha, $alphaOwner, $beta, $betaOwner] = $this->twoAgencies();
        $alphaLeadId = $this->createLead($alpha, 'Alpha Secret Buyer', '03001111111');
        $betaLeadId = $this->createLead($beta, 'Beta Secret Buyer', '03002222222');
        $betaAgent = User::factory()->create([
            'tenant_id' => $beta->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($beta))
            ->assertOk()
            ->assertJsonMissing(['name' => 'Alpha Secret Buyer'])
            ->assertJsonFragment(['name' => 'Beta Secret Buyer']);

        $csv = $this->actingAs($betaOwner, 'sanctum')
            ->get('/api/v1/panel/leads/export', $this->host($beta))
            ->assertOk()
            ->streamedContent();

        $this->assertStringNotContainsString('Alpha Secret Buyer', $csv);
        $this->assertStringContainsString('Beta Secret Buyer', $csv);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$alphaLeadId}", $this->host($beta))
            ->assertNotFound()
            ->assertDontSee('Alpha Secret Buyer', false);

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/leads/{$alphaLeadId}/status", ['status' => 'contacted'], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/leads/{$alphaLeadId}/assign", ['agent_id' => $betaAgent->id], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson("/api/v1/panel/leads/{$alphaLeadId}/notes", ['note' => 'Hijacked note'], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($beta))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Buyer', false)
            ->assertDontSee('Beta Secret Buyer', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$alphaLeadId}", $this->host($beta))
            ->assertNotFound()
            ->assertDontSee('Alpha Secret Buyer', false)
            ->assertDontSee('Beta Secret Buyer', false);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$betaLeadId}", $this->host($alpha))
            ->assertNotFound()
            ->assertDontSee('Beta Secret Buyer', false);

        $alphaLead = Lead::query()->withoutTenant()->findOrFail($alphaLeadId);
        $this->assertSame('Alpha Secret Buyer', $alphaLead->name);
        $this->assertSame(Lead::STATUS_NEW, $alphaLead->status);
        $this->assertSame($alphaOwner->id, $alphaLead->agent_id);
        $this->assertSame(0, $alphaLead->notes()->withoutTenant()->count());
        $this->assertSame('Beta Secret Buyer', Lead::query()->withoutTenant()->findOrFail($betaLeadId)->name);
    }

    public function test_agency_cannot_read_or_update_another_agencys_settings(): void
    {
        [$alpha, $alphaOwner, $beta, $betaOwner] = $this->twoAgencies();

        $this->actingAs($alphaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Alpha Secret Agency',
                'phone' => '03001111111',
                'about_text' => 'Alpha only copy.',
            ], $this->host($alpha))
            ->assertOk();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Beta Secret Agency',
                'phone' => '03002222222',
                'about_text' => 'Beta only copy.',
            ], $this->host($beta))
            ->assertOk();

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($beta))
            ->assertOk()
            ->assertJsonPath('data.name', 'Beta Secret Agency')
            ->assertJsonMissing(['name' => 'Alpha Secret Agency'])
            ->assertDontSee('Alpha Secret Agency', false)
            ->assertDontSee('Alpha only copy.', false);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Agency', false)
            ->assertDontSee('Alpha only copy.', false);

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Stolen Alpha Agency',
                'about_text' => 'Taken over.',
            ], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($betaOwner, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', ['subdomain' => 'stolen-alpha'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain', ['custom_domain' => 'www.stolen-alpha.pk'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings/onboarding/complete', [], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($betaOwner, 'sanctum')
            ->postJson('/api/v1/panel/settings', [
                'name' => 'Beta Updated Agency',
                'about_text' => 'Beta only copy.',
            ], $this->host($beta))
            ->assertOk()
            ->assertJsonPath('data.name', 'Beta Updated Agency');

        $alpha->refresh();
        $beta->refresh();

        $this->assertSame('Alpha Secret Agency', $alpha->name);
        $this->assertSame('alpha', $alpha->subdomain);
        $this->assertSame('Alpha only copy.', $alpha->settings['about_text'] ?? null);
        $this->assertNull($alpha->custom_domain);
        $this->assertNull($alpha->onboarding_completed_at);
        $this->assertSame('Beta Updated Agency', $beta->name);
        $this->assertSame('Beta only copy.', $beta->settings['about_text'] ?? null);
    }

    public function test_agency_cannot_read_or_update_another_agencys_images(): void
    {
        Storage::fake('media');
        [$alpha, $alphaOwner, $beta, $betaOwner] = $this->twoAgencies();
        $alphaPropertyId = $this->createProperty($alpha, $alphaOwner, ['title' => 'Alpha Secret Villa']);
        $betaPropertyId = $this->createProperty($beta, $betaOwner, ['title' => 'Beta Secret Villa']);
        $alphaImageId = $this->uploadImage($alpha, $alphaOwner, $alphaPropertyId);
        $betaImageId = $this->uploadImage($beta, $betaOwner, $betaPropertyId);

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$alphaPropertyId}/images", $this->host($beta))
            ->assertNotFound()
            ->assertJsonMissingPath('data.0.path');

        $this->actingAs($betaOwner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$alphaPropertyId.'/images', [
                'image' => UploadedFile::fake()->image('stolen.jpg', 400, 300),
            ], $this->headers($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$alphaPropertyId}/images/reorder", [
                'ids' => [$alphaImageId],
            ], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$alphaPropertyId}/images/{$alphaImageId}/cover", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->deleteJson("/api/v1/panel/properties/{$alphaPropertyId}/images/{$alphaImageId}", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($betaOwner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$betaPropertyId}/images/{$alphaImageId}/cover", [], $this->host($beta))
            ->assertNotFound();

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$alphaPropertyId}/images", $this->host($beta))
            ->assertNotFound()
            ->assertJsonMissingPath('data.0.path');

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$betaPropertyId}/images", $this->host($alpha))
            ->assertNotFound()
            ->assertJsonMissingPath('data.0.path');

        $this->assertSame(1, PropertyImage::query()->withoutTenant()->where('property_id', $alphaPropertyId)->count());
        $this->assertTrue((bool) PropertyImage::query()->withoutTenant()->findOrFail($alphaImageId)->is_cover);
        $this->assertSame(1, PropertyImage::query()->withoutTenant()->where('property_id', $betaPropertyId)->count());
        $this->assertNotNull(PropertyImage::query()->withoutTenant()->find($betaImageId));
    }

    public function test_agent_cannot_open_owner_only_settings_or_team_routes(): void
    {
        [$alpha] = $this->twoAgencies();
        $agent = User::factory()->create([
            'tenant_id' => $alpha->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings', ['name' => 'Agent Takeover'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->putJson('/api/v1/panel/settings/subdomain', ['subdomain' => 'agent-takeover'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain', ['custom_domain' => 'www.agent.pk'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings/custom-domain/verify', [], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/settings/onboarding/complete', [], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson('/api/v1/panel/team', [
                'name' => 'Other Agent',
                'email' => 'other@alpha.test',
            ], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->postJson("/api/v1/panel/team/{$agent->id}/resend", [], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($agent, 'sanctum')
            ->patchJson("/api/v1/panel/team/{$agent->id}/status", ['status' => 'inactive'], $this->host($alpha))
            ->assertForbidden();

        $this->assertSame('Alpha Homes', $alpha->fresh()->name);
        $this->assertSame('alpha', $alpha->fresh()->subdomain);
        $this->assertSame(User::STATUS_ACTIVE, $agent->fresh()->status);
    }

    public function test_super_admin_cannot_use_panel_routes_as_a_tenant_user(): void
    {
        [$alpha, $alphaOwner] = $this->twoAgencies();
        $admin = User::factory()->superAdmin()->create();
        $propertyId = $this->createProperty($alpha, $alphaOwner, ['title' => 'Alpha Secret Villa']);
        $leadId = $this->createLead($alpha, 'Alpha Secret Buyer', '03001111111');

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/properties', $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Villa', false);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['title' => 'Admin Listing']), $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}", $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Villa', false);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Buyer', false);

        $this->actingAs($admin, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$leadId}", $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Secret Buyer', false);

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/settings', $this->host($alpha))
            ->assertForbidden()
            ->assertDontSee('Alpha Homes', false);

        $this->actingAs($admin, 'sanctum')
            ->postJson('/api/v1/panel/settings', ['name' => 'Admin Takeover'], $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/team', $this->host($alpha))
            ->assertForbidden();

        $this->actingAs($admin, 'sanctum')
            ->getJson('/api/v1/panel/plan-usage', $this->host($alpha))
            ->assertForbidden();

        $this->assertSame('Alpha Homes', $alpha->fresh()->name);
        $this->assertSame(1, Property::query()->withoutTenant()->where('tenant_id', $alpha->id)->count());
        $this->assertSame('Alpha Secret Villa', Property::query()->withoutTenant()->findOrFail($propertyId)->title);
    }

    public function test_unknown_tenant_host_does_not_leak_data(): void
    {
        [$alpha, $alphaOwner] = $this->twoAgencies();
        $this->createProperty($alpha, $alphaOwner, ['title' => 'Alpha Secret Villa']);
        $this->createLead($alpha, 'Alpha Secret Buyer', '03001111111');

        $unknown = ['X-Tenant-Host' => 'missing.localhost'];

        $this->getJson('/api/v1/tenant/current', $unknown)
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found'])
            ->assertDontSee('Alpha Homes', false)
            ->assertDontSee('alpha', false);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Walk In',
            'phone' => '03001234567',
        ], $unknown)
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found'])
            ->assertDontSee('Alpha Secret Buyer', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson('/api/v1/panel/properties', $unknown)
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found'])
            ->assertDontSee('Alpha Secret Villa', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $unknown)
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found'])
            ->assertDontSee('Alpha Secret Buyer', false);

        $this->actingAs($alphaOwner, 'sanctum')
            ->getJson('/api/v1/panel/settings', $unknown)
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found'])
            ->assertDontSee('Alpha Homes', false);

        $this->assertSame(1, Lead::query()->withoutTenant()->count());
        $this->assertSame('Alpha Secret Buyer', Lead::query()->withoutTenant()->firstOrFail()->name);
    }

    /**
     * @return array{0: Tenant, 1: User, 2: Tenant, 3: User}
     */
    private function twoAgencies(): array
    {
        $this->seed(MasterDataSeeder::class);

        $plan = Plan::query()->create([
            'name' => 'Starter',
            'slug' => 'starter',
            'price_monthly' => 5000,
            'price_yearly' => 50000,
            'max_listings' => 20,
            'max_agents' => 5,
            'max_images_per_listing' => 10,
            'custom_domain_allowed' => true,
        ]);

        [$alpha, $alphaOwner] = $this->agency($plan, 'alpha', 'Alpha Homes');
        [$beta, $betaOwner] = $this->agency($plan, 'beta', 'Beta Homes');

        return [$alpha, $alphaOwner, $beta, $betaOwner];
    }

    /**
     * @return array{0: Tenant, 1: User}
     */
    private function agency(Plan $plan, string $subdomain, string $name): array
    {
        $tenant = Tenant::factory()->create([
            'name' => $name,
            'subdomain' => $subdomain,
            'slug' => $subdomain,
            'status' => Tenant::STATUS_ACTIVE,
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

    private function createProperty(Tenant $tenant, User $owner, array $overrides = []): int
    {
        return (int) $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function createLead(Tenant $tenant, string $name, string $phone): int
    {
        return (int) $this->postJson('/api/v1/site/leads', [
            'name' => $name,
            'phone' => $phone,
        ], $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function uploadImage(Tenant $tenant, User $owner, int $propertyId): int
    {
        return (int) $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('front.jpg', 400, 300),
            ], $this->headers($tenant))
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

    private function headers(Tenant $tenant): array
    {
        return [
            ...$this->host($tenant),
            'Accept' => 'application/json',
        ];
    }
}
