<?php

namespace Tests\Feature;

use App\Models\Area;
use App\Models\City;
use App\Models\Plan;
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

class MediaTest extends TestCase
{
    use RefreshDatabase;

    public function test_owner_can_upload_reorder_cover_and_delete_images(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->createProperty($tenant, $owner);

        $first = $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('front.jpg', 800, 600),
            ], $this->headers($tenant))
            ->assertCreated()
            ->assertJsonPath('data.is_cover', true);

        $firstId = $first->json('data.id');
        $this->assertStringEndsWith('.webp', (string) $first->json('data.path'));
        Storage::disk('media')->assertExists($first->json('data.path'));
        Storage::disk('media')->assertExists($first->json('data.thumb_path'));
        $this->assertSame('image/webp', Storage::disk('media')->mimeType($first->json('data.path')));

        $second = $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('side.png', 640, 480),
            ], $this->headers($tenant))
            ->assertCreated()
            ->assertJsonPath('data.is_cover', false);

        $secondId = $second->json('data.id');

        $this->actingAs($owner, 'sanctum')
            ->putJson("/api/v1/panel/properties/{$propertyId}/images/reorder", [
                'ids' => [$secondId, $firstId],
            ], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.0.id', $secondId)
            ->assertJsonPath('data.1.id', $firstId);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$propertyId}/images/{$firstId}/cover", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.is_cover', true);

        $this->actingAs($owner, 'sanctum')
            ->patchJson("/api/v1/panel/properties/{$propertyId}/images/{$secondId}/cover", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('data.is_cover', true);

        $this->assertFalse((bool) PropertyImage::query()->withoutTenant()->find($firstId)?->is_cover);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/panel/properties/{$propertyId}/images/{$secondId}", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('message', 'Image deleted.');

        $this->assertTrue((bool) PropertyImage::query()->withoutTenant()->find($firstId)?->is_cover);
        $this->assertDatabaseMissing('property_images', ['id' => $secondId]);
    }

    public function test_owner_can_upload_and_delete_a_listing_video(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->createProperty($tenant, $owner);
        $path = tempnam(sys_get_temp_dir(), 'vid');
        file_put_contents($path, hex2bin('000000186674797069736F6D0000000169736F6D'));
        $video = new UploadedFile($path, 'tour.mp4', 'video/mp4', null, true);

        $stored = $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/video', [
                'video' => $video,
            ], $this->headers($tenant))
            ->assertOk()
            ->json('data.video_file_url');

        $this->assertNotEmpty($stored);
        $property = \App\Models\Property::query()->withoutTenant()->findOrFail($propertyId);
        Storage::disk('media')->assertExists($property->video_path);

        $this->actingAs($owner, 'sanctum')
            ->deleteJson("/api/v1/panel/properties/{$propertyId}/video", [], $this->host($tenant))
            ->assertOk()
            ->assertJsonPath('message', 'Video deleted.');

        $this->assertNull($property->fresh()->video_path);
        @unlink($path);
    }

    public function test_plan_max_images_per_listing_is_enforced(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency(maxImages: 1);
        $propertyId = $this->createProperty($tenant, $owner);

        $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('one.jpg', 400, 300),
            ], $this->headers($tenant))
            ->assertCreated();

        $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('two.jpg', 400, 300),
            ], $this->headers($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['image']);
    }

    public function test_non_image_content_is_rejected(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->createProperty($tenant, $owner);

        $this->actingAs($owner, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->create('notes.txt', 20, 'text/plain'),
            ], $this->headers($tenant))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['image']);
    }

    public function test_agent_cannot_upload_to_another_agents_listing(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency();
        $agent = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);
        $other = User::factory()->create([
            'tenant_id' => $tenant->id,
            'role' => User::ROLE_AGENT,
        ]);

        $propertyId = $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(['agent_id' => $other->id]), $this->host($tenant))
            ->json('data.id');

        $this->actingAs($agent, 'sanctum')
            ->post('/api/v1/panel/properties/'.$propertyId.'/images', [
                'image' => UploadedFile::fake()->image('front.jpg', 400, 300),
            ], $this->headers($tenant))
            ->assertForbidden();
    }

    public function test_other_tenant_cannot_manage_images(): void
    {
        Storage::fake('media');
        [$tenant, $owner] = $this->agency();
        $propertyId = $this->createProperty($tenant, $owner);

        $other = Tenant::factory()->create(['subdomain' => 'beta', 'slug' => 'beta', 'status' => Tenant::STATUS_ACTIVE]);
        $otherOwner = User::factory()->agencyOwner()->create(['tenant_id' => $other->id]);

        $this->actingAs($otherOwner, 'sanctum')
            ->getJson("/api/v1/panel/properties/{$propertyId}/images", $this->host($other))
            ->assertNotFound();
    }

    private function createProperty(Tenant $tenant, User $owner): int
    {
        return (int) $this->actingAs($owner, 'sanctum')
            ->postJson('/api/v1/panel/properties', $this->listingPayload(), $this->host($tenant))
            ->assertCreated()
            ->json('data.id');
    }

    private function agency(int $maxImages = 10): array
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
            'max_images_per_listing' => $maxImages,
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

    private function headers(Tenant $tenant): array
    {
        return [
            ...$this->host($tenant),
            'Accept' => 'application/json',
        ];
    }
}
