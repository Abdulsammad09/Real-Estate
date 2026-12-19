<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use App\Models\ViewingRequest;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ViewingRequestTest extends TestCase
{
    use RefreshDatabase;

    public function test_buyer_can_request_a_viewing_and_agency_can_confirm_it(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();

        $this->postJson('/api/v1/site/viewing-requests', [
            'name' => 'Sana Malik',
            'phone' => '03001112233',
            'email' => 'sana@example.com',
            'property_id' => $property->id,
            'preferred_at' => now()->addDay()->toDateTimeString(),
            'message' => 'Please confirm a morning visit.',
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('message', 'Viewing request sent. The agency will confirm the visit time.')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.property_id', $property->id);

        $id = ViewingRequest::query()->withoutTenant()->value('id');

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/viewing-requests', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Sana Malik')
            ->assertJsonPath('data.0.status', 'pending');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/viewing-requests/{$id}/status", [
                'status' => 'confirmed',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'confirmed');

        $this->assertNotNull(ViewingRequest::query()->withoutTenant()->findOrFail($id)->scheduled_at);
    }

    public function test_agency_can_reschedule_or_decline_a_viewing(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();

        $this->postJson('/api/v1/site/viewing-requests', [
            'name' => 'Ali Raza',
            'phone' => '03004445566',
            'property_id' => $property->id,
            'preferred_at' => now()->addDays(2)->toDateTimeString(),
        ], $this->host($tenant))->assertCreated();

        $id = ViewingRequest::query()->withoutTenant()->value('id');
        $newTime = now()->addDays(3)->startOfHour()->toDateTimeString();

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/viewing-requests/{$id}/status", [
                'status' => 'rescheduled',
                'scheduled_at' => $newTime,
                'agency_note' => 'The agent is free after 4 pm.',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'rescheduled')
            ->assertJsonPath('data.agency_note', 'The agent is free after 4 pm.');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/viewing-requests/{$id}/status", [
                'status' => 'declined',
                'agency_note' => 'The owner is not available this week.',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'declined')
            ->assertJsonPath('data.scheduled_at', null);
    }

    public function test_viewing_request_requires_a_future_time_and_published_listing(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();

        $this->postJson('/api/v1/site/viewing-requests', [
            'name' => 'Past Visit',
            'phone' => '03001112233',
            'property_id' => $property->id,
            'preferred_at' => now()->subHour()->toDateTimeString(),
        ], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['preferred_at']);

        $property->forceFill(['status' => Property::STATUS_DRAFT])->save();

        $this->postJson('/api/v1/site/viewing-requests', [
            'name' => 'Draft Visit',
            'phone' => '03001112233',
            'property_id' => $property->id,
            'preferred_at' => now()->addDay()->toDateTimeString(),
        ], $this->host($tenant))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['property_id']);
    }

    public function test_other_agency_cannot_read_viewing_requests(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();

        $this->postJson('/api/v1/site/viewing-requests', [
            'name' => 'Hidden Visit',
            'phone' => '03001112233',
            'property_id' => $property->id,
            'preferred_at' => now()->addDay()->toDateTimeString(),
        ], $this->host($tenant))->assertCreated();

        $id = ViewingRequest::query()->withoutTenant()->value('id');

        $other = Tenant::factory()->create([
            'subdomain' => 'beta',
            'slug' => 'beta',
            'status' => Tenant::STATUS_ACTIVE,
        ]);
        Subscription::query()->create([
            'tenant_id' => $other->id,
            'plan_id' => Plan::query()->where('slug', 'starter')->value('id'),
            'status' => Subscription::STATUS_ACTIVE,
            'starts_at' => now()->subDay(),
            'ends_at' => now()->addMonth(),
        ]);
        $otherOwner = User::factory()->agencyOwner()->create(['tenant_id' => $other->id]);

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson("/api/v1/panel/viewing-requests/{$id}", $this->host($other))
            ->assertNotFound();
    }

    /**
     * @return array{0: Tenant, 1: User, 2: Property}
     */
    private function publishedListing(): array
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
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', [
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
            ], $this->host($tenant))
            ->assertCreated();

        $id = $created->json('data.id');
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return [$tenant, $owner, Property::query()->withoutTenant()->findOrFail($id)];
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
