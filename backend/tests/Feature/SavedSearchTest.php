<?php

namespace Tests\Feature;

use App\Mail\SavedSearchConfirmMail;
use App\Mail\SavedSearchMatchMail;
use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\SavedSearch;
use App\Models\Subscription;
use App\Models\Tenant;
use App\Models\User;
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class SavedSearchTest extends TestCase
{
    use RefreshDatabase;

    public function test_buyer_can_save_a_search_and_is_emailed_when_a_match_is_published(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->postJson('/api/v1/site/saved-searches', [
            'email' => 'buyer@example.com',
            'filters' => [
                'purpose' => 'sale',
                'city' => 'lahore',
            ],
        ], $this->host($tenant))
            ->assertCreated()
            ->assertJsonPath('message', 'Saved search alerts are on. We will email you when a matching listing is published.')
            ->assertJsonPath('data.email', 'buyer@example.com');

        Mail::assertSent(SavedSearchConfirmMail::class, fn (SavedSearchConfirmMail $mail) => $mail->search->email === 'buyer@example.com');

        $this->publish($tenant, $owner, 'Lahore Sale House', $city->id, 'sale');

        Mail::assertSent(SavedSearchMatchMail::class, function (SavedSearchMatchMail $mail) {
            return $mail->search->email === 'buyer@example.com' && $mail->property->title === 'Lahore Sale House';
        });
    }

    public function test_non_matching_listing_does_not_send_an_alert(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->postJson('/api/v1/site/saved-searches', [
            'email' => 'renter@example.com',
            'filters' => ['purpose' => 'rent'],
        ], $this->host($tenant))->assertCreated();

        $this->publish($tenant, $owner, 'Sale Only House', $city->id, 'sale');

        Mail::assertNotSent(SavedSearchMatchMail::class);
    }

    public function test_buyer_can_unsubscribe_from_saved_search_alerts(): void
    {
        Mail::fake();
        [$tenant, $owner] = $this->agency();
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->postJson('/api/v1/site/saved-searches', [
            'email' => 'buyer@example.com',
            'filters' => ['purpose' => 'sale'],
        ], $this->host($tenant))->assertCreated();

        $token = SavedSearch::query()->withoutTenant()->value('unsubscribe_token');

        $this->postJson('/api/v1/site/saved-searches/unsubscribe', [
            'token' => $token,
        ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('message', 'You will no longer receive alerts for this saved search.');

        $this->publish($tenant, $owner, 'After Unsubscribe House', $city->id, 'sale');

        Mail::assertNotSent(SavedSearchMatchMail::class);
        $this->assertFalse((bool) SavedSearch::query()->withoutTenant()->value('is_active'));
    }

    public function test_saved_search_requires_an_email(): void
    {
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/saved-searches', [
            'filters' => ['purpose' => 'sale'],
        ], $this->host($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['email']);
    }

    public function test_honeypot_does_not_save_a_search(): void
    {
        Mail::fake();
        [$tenant] = $this->agency();

        $this->postJson('/api/v1/site/saved-searches', [
            'email' => 'bot@example.com',
            'website' => 'https://spam.test',
            'filters' => ['purpose' => 'sale'],
        ], $this->host($tenant))->assertCreated();

        $this->assertSame(0, SavedSearch::query()->withoutTenant()->count());
        Mail::assertNothingSent();
    }

    public function test_saved_search_is_isolated_to_its_agency(): void
    {
        Mail::fake();
        [$alpha] = $this->agency('alpha');
        [$beta, $betaOwner] = $this->agency('beta');
        $city = City::query()->where('slug', 'lahore')->firstOrFail();

        $this->postJson('/api/v1/site/saved-searches', [
            'email' => 'alpha-buyer@example.com',
            'filters' => ['purpose' => 'sale'],
        ], $this->host($alpha))->assertCreated();

        $this->publish($beta, $betaOwner, 'Beta Sale House', $city->id, 'sale');

        Mail::assertNotSent(SavedSearchMatchMail::class);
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

    private function publish(Tenant $tenant, User $owner, string $title, int $cityId, string $purpose): Property
    {
        $area = Area::query()->where('city_id', $cityId)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        $created = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', [
                'title' => $title,
                'purpose' => $purpose,
                'property_type_id' => $type->id,
                'city_id' => $cityId,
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

        return Property::query()->withoutTenant()->findOrFail($id);
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
