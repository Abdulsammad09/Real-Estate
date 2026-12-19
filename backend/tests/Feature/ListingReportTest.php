<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\TrackEvent;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ListingReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_sees_views_clicks_and_inquiries_by_listing_and_agent(): void
    {
        [$tenant, $owner, $agent, $ownerListing, $agentListing] = $this->agencyWithListings();

        $this->getJson('/api/v1/site/properties/'.$ownerListing->slug, $this->host($tenant))->assertOk();
        $this->postJson('/api/v1/site/track-click', [
            'type' => TrackEvent::TYPE_CALL_CLICK,
            'property_id' => $ownerListing->id,
        ], $this->host($tenant))->assertCreated();
        $this->postJson('/api/v1/site/track-click', [
            'type' => TrackEvent::TYPE_WHATSAPP_CLICK,
            'property_id' => $agentListing->id,
        ], $this->host($tenant))->assertCreated();
        $this->postJson('/api/v1/site/leads', [
            'name' => 'Sana Malik',
            'phone' => '03001112233',
            'property_id' => $agentListing->id,
        ], $this->host($tenant))->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/reports', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.totals.listings', 2)
            ->assertJsonPath('data.totals.views', 1)
            ->assertJsonPath('data.totals.call_clicks', 1)
            ->assertJsonPath('data.totals.whatsapp_clicks', 1)
            ->assertJsonPath('data.totals.inquiries', 1)
            ->assertJsonFragment(['title' => 'Owner House', 'views' => 1, 'call_clicks' => 1])
            ->assertJsonFragment(['title' => 'Agent House', 'whatsapp_clicks' => 1, 'inquiries' => 1])
            ->assertJsonFragment(['name' => $agent->name, 'listings' => 1, 'inquiries' => 1]);
    }

    public function test_agent_sees_only_assigned_listing_reports(): void
    {
        [$tenant, $owner, $agent, $ownerListing, $agentListing] = $this->agencyWithListings();

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/reports', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.totals.listings', 1)
            ->assertJsonFragment(['title' => 'Agent House'])
            ->assertJsonMissing(['title' => 'Owner House']);

        $this->assertNotSame($ownerListing->id, $agentListing->id);
        $this->assertSame($owner->id, $ownerListing->agent_id);
    }

    public function test_agency_cannot_read_another_agencys_listing_report(): void
    {
        [$alpha, $alphaOwner] = $this->agency('alpha');
        [$beta, $betaOwner] = $this->agency('beta');
        $this->publish($alpha, $alphaOwner, 'Alpha Secret Villa');
        $this->publish($beta, $betaOwner, 'Beta House');

        $this->actingAs($betaOwner, 'sanctum')
            ->getJson('/api/v1/panel/reports', $this->host($beta))
            ->assertOk()
            ->assertJsonMissing(['title' => 'Alpha Secret Villa'])
            ->assertJsonFragment(['title' => 'Beta House']);
    }

    public function test_guest_cannot_read_listing_reports(): void
    {
        [$tenant] = $this->agency();

        $this->getJson('/api/v1/panel/reports', $this->host($tenant))
            ->assertUnauthorized();
    }

    /**
     * @return array{0: Tenant, 1: User, 2: User, 3: Property, 4: Property}
     */
    private function agencyWithListings(): array
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
            'status' => User::STATUS_ACTIVE,
        ]);
        $ownerListing = $this->publish($tenant, $owner, 'Owner House');
        $agentListing = $this->publish($tenant, $owner, 'Agent House', $agent->id);

        return [$tenant, $owner, $agent, $ownerListing, $agentListing];
    }

    /**
     * @return array{0: Tenant, 1: User}
     */
    private function agency(string $subdomain = 'alpha'): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create([
            'subdomain' => $subdomain,
            'slug' => $subdomain,
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $plan = Plan::query()->first() ?? Plan::query()->create([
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

    private function publish(Tenant $tenant, User $owner, string $title, ?int $agentId = null): Property
    {
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        $payload = [
            'title' => $title,
            'purpose' => 'sale',
            'property_type_id' => $type->id,
            'city_id' => $city->id,
            'area_id' => $area->id,
            'price' => 25000000,
            'area_value' => 10,
            'area_unit' => 'marla',
            'bedrooms' => 5,
            'status' => 'draft',
        ];
        if ($agentId) {
            $payload['agent_id'] = $agentId;
        }

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $payload, $this->host($tenant))
            ->assertCreated();

        $id = $created->json('data.id');
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return Property::query()->withoutTenant()->findOrFail($id);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
