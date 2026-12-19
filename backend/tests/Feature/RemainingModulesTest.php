<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\AuditLog;
use App\Models\City;
use App\Models\NoticeLog;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyReview;
use App\Models\PropertyType;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RemainingModulesTest extends TestCase
{
    use RefreshDatabase;

    public function test_listing_modules_price_history_duplicates_featured_schedule_and_commission(): void
    {
        [$tenant, $owner] = $this->agency();
        $payload = $this->listingPayload([
            'address' => '12 Street 4, DHA Phase 6',
            'down_payment' => 5000000,
            'installment_amount' => 250000,
            'installment_count' => 24,
            'commission_amount' => 500000,
            'commission_note' => 'Buyer side',
            'documents' => ['registry' => true, 'noc' => true],
            'is_featured' => true,
            'featured_starts_at' => now()->subDay()->toDateTimeString(),
            'featured_ends_at' => now()->addDay()->toDateTimeString(),
        ]);

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $payload, $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('data.down_payment', 5000000)
            ->assertJsonPath('data.installment_count', 24)
            ->assertJsonPath('data.documents.registry', true)
            ->assertJsonPath('data.commission_amount', 500000);

        $id = $created->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties/duplicate-check', [
                'address' => '12 Street 4, DHA Phase 6',
                'price' => 25000000,
                'area_value' => 10,
                'area_unit' => 'marla',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.id', $id);

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$id}", ['price' => 24000000], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.price', 24000000);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        $slug = Property::query()->withoutTenant()->findOrFail($id)->slug;

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.featured.0.id', $id);

        $this->getJson('/api/v1/site/properties/'.$slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.down_payment', 5000000)
            ->assertJsonPath('data.price_history.0.price', 24000000)
            ->assertJsonPath('data.documents.noc', true);

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$id}", [
                'featured_ends_at' => now()->subHour()->toDateTimeString(),
            ], $this->host($tenant))
            ->assertOk();

        $this->getJson('/api/v1/site/home', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.featured', []);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", [
                'status' => 'sold',
                'commission_amount' => 750000,
                'commission_note' => 'Closed',
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.commission_amount', 750000);

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/commissions', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('total_commission', 750000)
            ->assertJsonPath('data.0.id', $id);

        $this->assertTrue(AuditLog::query()->withoutTenant()->where('tenant_id', $tenant->id)->where('action', 'property.created')->exists());
        $this->assertTrue(AuditLog::query()->withoutTenant()->where('tenant_id', $tenant->id)->where('action', 'property.sold')->exists());

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/audit-logs', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.action', 'property.sold');
    }

    public function test_buyer_review_is_hidden_until_approved(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();

        $this->postJson('/api/v1/site/properties/'.$property->slug.'/reviews', [
            'name' => 'Hina Shah',
            'phone' => '03001234567',
            'rating' => 5,
            'body' => 'The visit was clear and the house matched the photos.',
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('message', 'Review submitted. It will appear after the agency approves it.');

        $this->getJson('/api/v1/site/properties/'.$property->slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.reviews', []);

        $reviewId = PropertyReview::query()->withoutTenant()->value('id');

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/reviews/{$reviewId}/status", ['status' => 'approved'], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->getJson('/api/v1/site/properties/'.$property->slug, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.reviews.0.name', 'Hina Shah')
            ->assertJsonPath('data.reviews.0.rating', 5);
    }

    public function test_lead_logs_sms_and_whatsapp_notices_when_agency_numbers_are_saved(): void
    {
        [$tenant, $owner, $property] = $this->publishedListing();
        $tenant->update([
            'phone' => '+923001112233',
            'whatsapp' => '+923001112244',
        ]);

        $this->postJson('/api/v1/site/leads', [
            'name' => 'Omar Ali',
            'phone' => '03005556677',
            'property_id' => $property->id,
            'message' => 'Please call me.',
        ], $this->host($tenant))->assertCreated();

        $this->assertSame(2, NoticeLog::query()->withoutTenant()->where('tenant_id', $tenant->id)->count());

        $this->actingAs($owner, 'sanctum')
            ->getJson('/api/v1/panel/notices', $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.event', 'lead');
    }

    public function test_other_agency_cannot_read_audit_logs(): void
    {
        [$tenant, $owner] = $this->agency();
        $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(), $this->host($tenant))
            ->assertCreated();

        [$other, $otherOwner] = $this->agency('beta');

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson('/api/v1/panel/audit-logs', $this->host($other))
            ->assertOk()
            ->assertJsonPath('data', []);
    }

    private function publishedListing(): array
    {
        [$tenant, $owner] = $this->agency();
        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['status' => 'published', 'address' => '8 Canal Road']), $this->host($tenant))
            ->assertCreated();

        $property = Property::query()->withoutTenant()->findOrFail($created->json('data.id'));

        return [$tenant, $owner, $property];
    }

    private function agency(string $subdomain = 'alpha'): array
    {
        $this->seed(MasterDataSeeder::class);

        $tenant = Tenant::factory()->create([
            'subdomain' => $subdomain,
            'slug' => $subdomain,
            'status' => Tenant::STATUS_ACTIVE,
        ]);

        $plan = Plan::query()->create([
            'name' => 'Starter '.$subdomain,
            'slug' => 'starter-'.$subdomain,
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
            'floors' => 2,
            'floor_number' => 1,
            'status' => 'draft',
        ], $overrides);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
