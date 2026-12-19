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
use Database\Seeders\MasterDataSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ShortlistTest extends TestCase
{
    use RefreshDatabase;

    public function test_shortlist_returns_saved_listings_for_the_current_agency(): void
    {
        [$tenant, $owner] = $this->agency();
        $first = $this->publish($tenant, $owner, 'Saved House One');
        $second = $this->publish($tenant, $owner, 'Saved House Two');

        $this->getJson('/api/v1/site/shortlist?ids='.$second->id.','.$first->id, $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Saved House Two')
            ->assertJsonPath('data.1.title', 'Saved House One');
    }

    public function test_shortlist_hides_another_agencys_listings_and_drafts(): void
    {
        [$alpha, $alphaOwner] = $this->agency('alpha');
        [$beta, $betaOwner] = $this->agency('beta');
        $alphaListing = $this->publish($alpha, $alphaOwner, 'Alpha Saved House');
        $betaListing = $this->publish($beta, $betaOwner, 'Beta Saved House');
        $draftId = $this->draft($beta, $betaOwner, 'Beta Draft House');

        $this->getJson('/api/v1/site/shortlist?ids='.$alphaListing->id.','.$betaListing->id.','.$draftId, $this->host($beta))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Beta Saved House')
            ->assertJsonMissing(['title' => 'Alpha Saved House'])
            ->assertJsonMissing(['title' => 'Beta Draft House']);
    }

    public function test_empty_shortlist_returns_no_listings(): void
    {
        [$tenant] = $this->agency();

        $this->getJson('/api/v1/site/shortlist', $this->host($tenant))
            ->assertOk()
            ->assertJsonCount(0, 'data');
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

    private function publish(Tenant $tenant, User $owner, string $title): Property
    {
        $id = $this->draft($tenant, $owner, $title);
        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$id}/status", ['status' => 'published'], $this->host($tenant))
            ->assertOk();

        return Property::query()->withoutTenant()->findOrFail($id);
    }

    private function draft(Tenant $tenant, User $owner, string $title): int
    {
        $city = City::query()->where('slug', 'lahore')->firstOrFail();
        $area = Area::query()->where('city_id', $city->id)->where('slug', 'dha-phase-6')->firstOrFail();
        $type = PropertyType::query()->where('slug', 'house')->firstOrFail();

        return (int) $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', [
                'title' => $title,
                'purpose' => 'sale',
                'property_type_id' => $type->id,
                'city_id' => $city->id,
                'area_id' => $area->id,
                'price' => 18000000,
                'area_value' => 8,
                'area_unit' => 'marla',
                'bedrooms' => 4,
                'status' => 'draft',
            ], $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function host(Tenant $tenant): array
    {
        return ['X-Tenant-Host' => $tenant->subdomain.'.localhost'];
    }
}
