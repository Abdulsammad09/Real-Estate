<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TrackEvent;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LeadTest extends TestCase
{
    use RefreshDatabase;

    public function test_public_inquiry_creates_a_lead_and_normalizes_phone(): void
    {
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->publishedProperty($tenant, $owner);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'email' => 'ayesha@example.com',
            'message' => 'I want to visit this house.',
            'property_id' => $propertyId,
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('message', 'Thank you! We will contact you soon.')
            ->assertJsonPath('data.phone', '+923001234567')
            ->assertJsonPath('data.source', 'inquiry_form')
            ->assertJsonPath('data.status', 'new')
            ->assertJsonPath('data.agent_id', $owner->id);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Ayesha Khan');
    }

    public function test_plus_ninety_two_phone_is_accepted(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ali Raza',
            'phone' => '+923001234567',
            'source' => 'contact_page',
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.phone', '+923001234567')
            ->assertJsonPath('data.source', 'contact_page');
    }

    public function test_lead_requires_name_and_phone(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'message' => 'Hello',
        ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['name', 'phone']);
    }

    public function test_invalid_phone_is_rejected(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Bad Phone',
            'phone' => '12345',
        ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['phone']);
    }

    public function test_inquiry_is_disabled_on_sold_listings(): void
    {
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->publishedProperty($tenant, $owner);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$propertyId}/status", ['status' => 'sold'], $this->host($tenant))
            ->assertOk();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'property_id' => $propertyId,
        ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['property_id']);
    }

    public function test_honeypot_does_not_create_a_lead(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Spam Bot',
            'phone' => '03001234567',
            'website' => 'https://spam.test',
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data', null);

        $this->assertSame(0, Lead::query()->withoutTenant()->count());
    }

    public function test_inquiry_rate_limit_blocks_the_fourth_attempt(): void
    {
        [$tenant] = $this->agency();
        $payload = [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
        ];

        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/api/v1/site/leads', $payload, $this->host($tenant))->assertCreated();
        }

        $this->postJson('/api/v1/site/leads', $payload, $this->host($tenant))
            ->assertStatus(429);
    }

    public function test_whatsapp_and_call_clicks_are_track_events_not_leads(): void
    {
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->publishedProperty($tenant, $owner);

        $this->postJson('/api/v1/site/track-click', [
            'type' => 'whatsapp_click',
            'property_id' => $propertyId,
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('message', 'Click recorded.');

        $this->postJson('/api/v1/site/track-click', [
            'type' => 'call_click',
            'property_id' => $propertyId,
        ], $this->host($tenant))
            ->assertCreated();

        $this->assertSame(0, Lead::query()->withoutTenant()->count());
        $this->assertSame(2, TrackEvent::query()->withoutTenant()->count());

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/leads/track-counts', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.whatsapp_click', 1)
            ->assertJsonPath('data.call_click', 1);
    }

    public function test_lead_auto_assigns_to_the_property_agent(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);
        $propertyId = $this->publishedProperty($tenant, $owner, ['agent_id' => $agent->id]);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'property_id' => $propertyId,
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.agent_id', $agent->id);
    }

    public function test_owner_sees_all_leads_and_agent_sees_only_assigned_leads(): void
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

        $agentProperty = $this->publishedProperty($tenant, $owner, ['agent_id' => $agent->id, 'title' => 'Agent House']);
        $otherProperty = $this->publishedProperty($tenant, $owner, ['agent_id' => $other->id, 'title' => 'Other House']);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Agent Lead',
            'phone' => '03001111111',
            'property_id' => $agentProperty,
        ], $this->host($tenant))->assertCreated();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Other Lead',
            'phone' => '03002222222',
            'property_id' => $otherProperty,
        ], $this->host($tenant))->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/leads', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Agent Lead');
    }

    public function test_agent_cannot_view_another_agents_lead(): void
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
        $propertyId = $this->publishedProperty($tenant, $owner, ['agent_id' => $other->id]);

        $leadId = $this->postJson('/api/v1/site/leads', [
            'name' => 'Other Lead',
            'phone' => '03002222222',
            'property_id' => $propertyId,
        ], $this->host($tenant))->json('data.id');

        $this->actingAs($agent, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$leadId}", $this->host($tenant))
            ->assertForbidden();
    }

    public function test_other_tenant_cannot_read_a_lead(): void
    {
        [$tenant] = $this->agency();
        $leadId = $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
        ], $this->host($tenant))->json('data.id');

        $other = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta', 'status' => Tenant::STATUS_ACTIVE]);
        $otherOwner = User::factory()->agencyOwner()->create(['tenant_id' => $other->id]);

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$leadId}", $this->host($other))
            ->assertNotFound();
    }

    public function test_owner_can_update_status_assign_and_add_a_note(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
            'name' => 'Sara Agent',
        ]);

        $leadId = $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
        ], $this->host($tenant))->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/leads/{$leadId}/status", ['status' => 'contacted'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'contacted');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/leads/{$leadId}/assign", ['agent_id' => $agent->id], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.agent_id', $agent->id);

        $this->actingAs($owner, 'sanctum')
            ->postJson("/api/v1/panel/leads/{$leadId}/notes", ['note' => 'Called the buyer.'], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.note', 'Called the buyer.');

        $this->actingAs($agent, 'sanctum')
            ->getJson("/api/v1/panel/leads/{$leadId}", $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.notes.0.note', 'Called the buyer.');
    }

    public function test_agent_cannot_assign_a_lead(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);
        $propertyId = $this->publishedProperty($tenant, $owner, ['agent_id' => $agent->id]);
        $leadId = $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'property_id' => $propertyId,
        ], $this->host($tenant))->json('data.id');

        $this->actingAs($agent, 'sanctum')
            ->patchJson("/api/v1/panel/leads/{$leadId}/assign", ['agent_id' => $owner->id], $this->host($tenant))
            ->assertForbidden();
    }

    public function test_owner_can_filter_and_export_leads(): void
    {
        [$tenant, $owner] = $this->agency();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
            'source' => 'inquiry_form',
        ], $this->host($tenant))->assertCreated();

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Contact Person',
            'phone' => '03007654321',
            'source' => 'contact_page',
        ], $this->host($tenant))->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/leads?source=contact_page&search=Contact', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Contact Person');

        $csv = $this->actingAs($owner, 'sanctum')
            ->get('/api/v1/panel/leads/export', $this->host($tenant))
            ->assertOk()
            ->streamedContent();

        $this->assertStringContainsString('Ayesha Khan', $csv);
        $this->assertStringContainsString('+923001234567', $csv);
        $this->assertStringContainsString('Contact Person', $csv);
    }

    public function test_unknown_host_cannot_submit_an_inquiry(): void
    {
        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
        ], ['X-Tenant-Host' => 'missing.localhost'])
            ->assertNotFound()
            ->assertJson(['message' => 'Website not found']);
    }

    public function test_pending_tenant_cannot_accept_inquiries(): void
    {
        $tenant = Tenant::factory()->pending()->create([
            'subdomain' => 'pendingco',
            'slug' => 'pendingco',
        ]);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Ayesha Khan',
            'phone' => '03001234567',
        ], $this->host($tenant))
            ->assertStatus(422);
    }

    private function publishedProperty(Tenant $tenant, User $owner, array $overrides = []): int
    {
        $id = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload($overrides), $this->host($tenant))
            ->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return $id;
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
