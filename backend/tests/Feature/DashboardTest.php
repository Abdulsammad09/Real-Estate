<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Lead;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DashboardTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_sees_agency_listing_lead_and_plan_stats(): void
    {
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $this->createProperty($tenant, $owner, ['title' => 'Draft House', 'status' => Property::STATUS_DRAFT]);
        $published = $this->createProperty($tenant, $owner, [
            'title' => 'Published House',
            'status' => Property::STATUS_PUBLISHED,
            'agent_id' => $agent->id,
        ]);
        $this->createProperty($tenant, $owner, [
            'title' => 'Sold House',
            'status' => Property::STATUS_SOLD,
            'purpose' => 'sale',
        ]);

        $this->createLead($tenant, $owner, ['name' => 'New One', 'status' => Lead::STATUS_NEW]);
        $this->createLead($tenant, $agent, [
            'name' => 'Assigned New',
            'status' => Lead::STATUS_NEW,
            'property_id' => $published->id,
        ]);
        $this->createLead($tenant, $owner, [
            'name' => 'Older Lead',
            'status' => Lead::STATUS_CONTACTED,
            'created_at' => now('Asia/Karachi')->subDays(10)->utc(),
        ]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/dashboard', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.listings.total', 3)
            ->assertJsonPath('data.listings.draft', 1)
            ->assertJsonPath('data.listings.published', 1)
            ->assertJsonPath('data.listings.sold', 1)
            ->assertJsonPath('data.listings.rented', 0)
            ->assertJsonPath('data.listings.archived', 0)
            ->assertJsonPath('data.new_leads', 2)
            ->assertJsonPath('data.leads.today', 2)
            ->assertJsonPath('data.leads.last_7_days', 2)
            ->assertJsonPath('data.leads.last_30_days', 3)
            ->assertJsonPath('data.leads.by_status.new', 2)
            ->assertJsonPath('data.leads.by_status.contacted', 1)
            ->assertJsonPath('data.plan_usage.plan', 'Starter')
            ->assertJsonPath('data.plan_usage.listings_used', 2)
            ->assertJsonPath('data.plan_usage.listings_limit', 20)
            ->assertJsonPath('data.plan_usage.agents_used', 1)
            ->assertJsonPath('data.plan_usage.tenant_status', 'active');
    }

    public function test_agent_sees_only_assigned_properties_and_leads(): void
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

        $this->createProperty($tenant, $owner, [
            'title' => 'Agent Draft',
            'status' => Property::STATUS_DRAFT,
            'agent_id' => $agent->id,
        ]);
        $this->createProperty($tenant, $owner, [
            'title' => 'Agent Published',
            'status' => Property::STATUS_PUBLISHED,
            'agent_id' => $agent->id,
        ]);
        $this->createProperty($tenant, $owner, [
            'title' => 'Other Published',
            'status' => Property::STATUS_PUBLISHED,
            'agent_id' => $other->id,
        ]);

        $this->createLead($tenant, $agent, ['name' => 'Mine', 'status' => Lead::STATUS_NEW]);
        $this->createLead($tenant, $agent, ['name' => 'Mine Contacted', 'status' => Lead::STATUS_CONTACTED]);
        $this->createLead($tenant, $other, ['name' => 'Theirs', 'status' => Lead::STATUS_NEW]);

        $this->actingAs($agent, 'sanctum')
            ->getJson('/api/v1/panel/dashboard', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.listings.total', 2)
            ->assertJsonPath('data.listings.draft', 1)
            ->assertJsonPath('data.listings.published', 1)
            ->assertJsonPath('data.new_leads', 1)
            ->assertJsonPath('data.leads.today', 2)
            ->assertJsonPath('data.leads.by_status.new', 1)
            ->assertJsonPath('data.leads.by_status.contacted', 1)
            ->assertJsonPath('data.plan_usage.listings_used', 2)
            ->assertJsonPath('data.plan_usage.agents_used', 2);
    }

    public function test_dashboard_is_tenant_scoped(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->createProperty($tenant, $owner, [
            'title' => 'Alpha House',
            'status' => Property::STATUS_PUBLISHED,
        ]);
        $this->createLead($tenant, $owner, ['name' => 'Alpha Lead', 'status' => Lead::STATUS_NEW]);

        $other = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
        ]);
        $otherOwner = User::factory()->agencyOwner()->create(['tenant_id' => $other->id]);
        $this->subscribe($other);
        $this->createProperty($other, $otherOwner, [
            'title' => 'Beta House',
            'status' => Property::STATUS_PUBLISHED,
        ]);
        $this->createLead($other, $otherOwner, ['name' => 'Beta Lead', 'status' => Lead::STATUS_NEW]);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/dashboard', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.listings.total', 1)
            ->assertJsonPath('data.new_leads', 1);

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson('/api/v1/panel/dashboard', $this->host($tenant))
            ->assertForbidden();

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson('/api/v1/panel/dashboard', $this->host($other))
            ->assertOk()
            ->assertJsonPath('data.listings.total', 1)
            ->assertJsonPath('data.new_leads', 1);
    }

    public function test_guest_cannot_read_dashboard(): void
    {
        [$tenant] = $this->agency();

        $this->getJson('/api/v1/panel/dashboard', $this->host($tenant))
            ->assertUnauthorized();
    }

    private function agency(): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create([
            'subdomain' => 'alpha',
            'slug' => 'alpha',
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $this->subscribe($tenant);

        $owner = User::factory()->agencyOwner()->create(['tenant_id' => $tenant->id]);

        return [$tenant, $owner];
    }

    private function subscribe(Tenant $tenant): void
    {
        $plan = Plan::query()->firstOrCreate(
            ['slug' => 'starter'],
            [
                'name' => 'Starter',
                'price_monthly' => 5000,
                'price_yearly' => 50000,
                'max_listings' => 20,
                'max_agents' => 5,
                'max_images_per_listing' => 10,
                'custom_domain_allowed' => false,
            ]
        );

        Subscription::query()->create([
            'tenant_id' => $tenant->id,
            'plan_id' => $plan->id,
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addMonth(),
        ]);
    }

    private function createProperty(Tenant $tenant, User $agent, array $overrides = []): Property
    {
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();
        $title = $overrides['title'] ?? 'DHA Family House';

        $property = new Property(array_merge([
            'reference_code' => 'PRP-'.fake()->unique()->numerify('#####'),
            'title' => $title,
            'slug' => str($title)->slug().'-'.fake()->unique()->numerify('###'),
            'purpose' => 'sale',
            'property_type_id' => $type->id,
            'city_id' => $city->id,
            'area_id' => $area->id,
            'price' => 25000000,
            'area_value' => 10,
            'area_unit' => 'marla',
            'area_sqft' => 2250,
            'bedrooms' => 5,
            'status' => Property::STATUS_DRAFT,
            'agent_id' => $agent->id,
        ], $overrides));
        $property->tenant_id = $tenant->id;
        $property->save();

        return $property;
    }

    private function createLead(Tenant $tenant, User $agent, array $overrides = []): Lead
    {
        $createdAt = $overrides['created_at'] ?? now();
        unset($overrides['created_at']);

        $lead = new Lead(array_merge([
            'agent_id' => $agent->id,
            'name' => 'Ayesha Khan',
            'phone' => '+923001234567',
            'source' => Lead::SOURCE_INQUIRY_FORM,
            'status' => Lead::STATUS_NEW,
        ], $overrides));
        $lead->tenant_id = $tenant->id;
        $lead->timestamps = false;
        $lead->created_at = $createdAt;
        $lead->updated_at = $createdAt;
        $lead->save();

        return $lead;
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
