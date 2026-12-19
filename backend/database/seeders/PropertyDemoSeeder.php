<?php

namespace Database\Seeders;

use App\Models\Amenity;
use App\Models\Area;
use App\Models\City;
use App\Models\Property;
use App\Models\PropertyCounter;
use App\Models\PropertyImage;
use App\Models\PropertyType;
use App\Models\Tenant;
use App\Models\User;
use App\Support\AreaConverter;
use App\Support\GdImageProcessor;
use App\Support\Slug;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Database\Seeder;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use RuntimeException;

class PropertyDemoSeeder extends Seeder
{
    public function run(): void
    {
        $tenant = Tenant::query()->where('subdomain', 'alpha')->first();
        if (! $tenant) {
            $this->command?->warn('Alpha tenant was not found. Demo listings were skipped.');

            return;
        }

        app(TenantContext::class)->set($tenant);
        $owner = User::query()->where('tenant_id', $tenant->id)->where('role', User::ROLE_AGENCY_OWNER)->first();

        foreach ($this->listings() as $index => $listing) {
            $this->seedListing($tenant, $owner, $listing, $index);
        }

        $this->replaceLeftoverIllustrations($tenant);
        TenantCache::bump($tenant->id);
    }

    private function seedListing(Tenant $tenant, ?User $owner, array $listing, int $index): void
    {
        $city = City::query()->where('slug', $listing['city'])->first();
        $area = $city ? Area::query()->where('city_id', $city->id)->where('slug', $listing['area'])->first() : null;
        $type = PropertyType::query()->where('slug', $listing['type'])->first();
        if (! $city || ! $area || ! $type) {
            return;
        }

        $slug = Slug::make($listing['title']);
        $property = Property::query()->where('slug', $slug)->first();
        if (! $property) {
            $property = new Property();
            $property->tenant_id = $tenant->id;
            $property->reference_code = $this->nextReference($tenant->id);
            $property->slug = $slug;
        }

        $plot = $type->category === 'plot';
        $property->fill([
            'title' => $listing['title'],
            'description' => $listing['description'],
            'purpose' => $listing['purpose'],
            'property_type_id' => $type->id,
            'city_id' => $city->id,
            'area_id' => $area->id,
            'address' => $listing['address'],
            'price' => $listing['price'],
            'price_negotiable' => $listing['negotiable'],
            'area_value' => $listing['area_value'],
            'area_unit' => $listing['area_unit'],
            'area_sqft' => AreaConverter::toSqft($listing['area_value'], $listing['area_unit']),
            'bedrooms' => $plot ? null : $listing['bedrooms'],
            'bathrooms' => $plot ? null : $listing['bathrooms'],
            'floors' => $plot ? null : ($listing['floors'] ?? null),
            'floor_number' => $plot ? null : ($listing['floor_number'] ?? null),
            'plot_length' => $plot ? ($listing['plot_length'] ?? null) : null,
            'plot_width' => $plot ? ($listing['plot_width'] ?? null) : null,
            'is_corner_plot' => $plot ? (bool) ($listing['is_corner_plot'] ?? false) : null,
            'has_boundary_wall' => $plot ? (bool) ($listing['has_boundary_wall'] ?? false) : null,
            'furnished' => $plot ? null : ($listing['furnished'] ?? null),
            'status' => Property::STATUS_PUBLISHED,
            'is_featured' => $listing['featured'],
            'agent_id' => $owner?->id,
            'published_at' => now()->subDays(10 - $index),
        ]);
        $property->save();
        $this->syncAmenities($property, $listing['amenities'] ?? []);
        $this->replacePhotos($property, $listing['photos']);
    }

    private function syncAmenities(Property $property, array $slugs): void
    {
        $sync = [];
        foreach (Amenity::query()->whereIn('slug', $slugs)->pluck('id') as $amenityId) {
            $sync[$amenityId] = ['tenant_id' => $property->tenant_id];
        }
        $property->amenities()->sync($sync);
    }

    private function replacePhotos(Property $property, array $photoIds): void
    {
        $property->load('images');
        $processor = app(GdImageProcessor::class);
        foreach ($property->images as $image) {
            $processor->deletePaths($image->path, $image->thumb_path, $image->medium_path);
            $image->delete();
        }

        foreach ($photoIds as $offset => $photoId) {
            $path = $this->downloadPhoto($photoId);
            $file = new UploadedFile($path, $photoId.'.jpg', 'image/jpeg', null, true);
            $stored = $processor->storePropertyImage($file, (int) $property->tenant_id, (int) $property->id);

            PropertyImage::query()->create([
                'tenant_id' => $property->tenant_id,
                'property_id' => $property->id,
                'path' => $stored['path'],
                'medium_path' => $stored['medium_path'],
                'thumb_path' => $stored['thumb_path'],
                'sort_order' => $offset + 1,
                'is_cover' => $offset === 0,
            ]);
        }
    }

    private function replaceLeftoverIllustrations(Tenant $tenant): void
    {
        $disk = Storage::disk((string) config('media.disk'));

        Property::query()
            ->where('tenant_id', $tenant->id)
            ->where('status', Property::STATUS_PUBLISHED)
            ->with('images')
            ->get()
            ->each(function (Property $property) use ($disk) {
                $cover = $property->images->firstWhere('is_cover', true) ?? $property->images->first();
                if (! $cover?->medium_path || ! $disk->exists($cover->medium_path) || $disk->size($cover->medium_path) >= 20000) {
                    return;
                }

                $this->replacePhotos($property, ['1396122', '1571460', '1080721', '280232']);
            });
    }

    private function photosAreCurrent(Property $property, int $expected): bool
    {
        if ($property->images->count() !== $expected) {
            return false;
        }

        $disk = Storage::disk((string) config('media.disk'));
        $cover = $property->images->firstWhere('is_cover', true) ?? $property->images->first();
        if (! $cover?->medium_path || ! $disk->exists($cover->medium_path)) {
            return false;
        }

        return $disk->size($cover->medium_path) >= 40000;
    }

    private function downloadPhoto(string $photoId): string
    {
        $directory = storage_path('app/seed-photos');
        if (! is_dir($directory)) {
            mkdir($directory, 0775, true);
        }

        $path = $directory.DIRECTORY_SEPARATOR.'pexels-'.$photoId.'.jpg';
        if (is_file($path) && filesize($path) > 40000) {
            return $path;
        }

        $response = Http::timeout(40)
            ->withHeaders(['User-Agent' => 'RealEstateSaaSDemo/1.0'])
            ->get('https://images.pexels.com/photos/'.$photoId.'/pexels-photo-'.$photoId.'.jpeg', [
                'auto' => 'compress',
                'cs' => 'tinysrgb',
                'w' => 1920,
            ]);

        if (! $response->successful() || strlen($response->body()) < 40000) {
            throw new RuntimeException('Could not download seed photo '.$photoId.'.');
        }

        file_put_contents($path, $response->body());

        return $path;
    }

    private function nextReference(int $tenantId): string
    {
        return DB::transaction(function () use ($tenantId) {
            $counter = PropertyCounter::query()->lockForUpdate()->find($tenantId);
            if (! $counter) {
                PropertyCounter::query()->create(['tenant_id' => $tenantId, 'next_number' => 1]);
                $counter = PropertyCounter::query()->lockForUpdate()->findOrFail($tenantId);
            }
            $number = $counter->next_number;
            $counter->next_number = $number + 1;
            $counter->save();

            return 'PRP-'.str_pad((string) $number, 5, '0', STR_PAD_LEFT);
        });
    }

    private function listings(): array
    {
        return [
            [
                'title' => 'Canal View House DHA Phase 6',
                'purpose' => 'sale',
                'type' => 'house',
                'city' => 'lahore',
                'area' => 'dha-phase-6',
                'price' => 32500000,
                'negotiable' => true,
                'area_value' => 10,
                'area_unit' => 'marla',
                'bedrooms' => 4,
                'bathrooms' => 5,
                'floors' => 2,
                'floor_number' => null,
                'furnished' => 'semi',
                'featured' => true,
                'address' => 'Street 12, DHA Phase 6, Lahore',
                'description' => 'A 10 marla family house with a wide lounge, servant quarter, and covered parking. The asking price is negotiable.',
                'amenities' => ['parking', 'electricity-backup', 'water-supply', 'gas', 'servant-quarter', 'lawn', 'security'],
                'photos' => ['106399', '1571460', '1080721', '280232', '1571463'],
            ],
            [
                'title' => 'One Kanal House Bahria Town Lahore',
                'purpose' => 'sale',
                'type' => 'house',
                'city' => 'lahore',
                'area' => 'bahria-town',
                'price' => 78500000,
                'negotiable' => false,
                'area_value' => 1,
                'area_unit' => 'kanal',
                'bedrooms' => 5,
                'bathrooms' => 6,
                'floors' => 2,
                'floor_number' => null,
                'furnished' => 'none',
                'featured' => true,
                'address' => 'Sector C, Bahria Town, Lahore',
                'description' => 'One kanal house on a quiet street, with a lawn, drawing room, and five bedrooms.',
                'amenities' => ['parking', 'lawn', 'security', 'mosque-nearby', 'school-nearby'],
                'photos' => ['323780', '1457842', '2724749', '1115804', '1571468'],
            ],
            [
                'title' => 'Gulberg Apartment for Sale',
                'purpose' => 'sale',
                'type' => 'flat',
                'city' => 'lahore',
                'area' => 'gulberg',
                'price' => 24500000,
                'negotiable' => true,
                'area_value' => 8,
                'area_unit' => 'marla',
                'bedrooms' => 3,
                'bathrooms' => 3,
                'floors' => 1,
                'floor_number' => 4,
                'furnished' => 'full',
                'featured' => false,
                'address' => 'Main Boulevard, Gulberg, Lahore',
                'description' => 'Furnished apartment on the 4th floor with three bedrooms, a fitted kitchen, and lift access.',
                'amenities' => ['parking', 'electricity-backup', 'security', 'market-nearby'],
                'photos' => ['1571453', '1918291', '2029667', '1454806', '1643383'],
            ],
            [
                'title' => 'Johar Town Upper Portion',
                'purpose' => 'sale',
                'type' => 'upper-portion',
                'city' => 'lahore',
                'area' => 'johar-town',
                'price' => 16800000,
                'negotiable' => false,
                'area_value' => 7,
                'area_unit' => 'marla',
                'bedrooms' => 3,
                'bathrooms' => 3,
                'floors' => 1,
                'floor_number' => 1,
                'furnished' => 'none',
                'featured' => false,
                'address' => 'Block G, Johar Town, Lahore',
                'description' => 'Independent upper portion on the 1st floor, with a separate entrance and roof rights as stated by the owner.',
                'amenities' => ['water-supply', 'gas', 'school-nearby'],
                'photos' => ['210617', '280232', '271624', '1080721'],
            ],
            [
                'title' => 'Five Marla Plot DHA Phase 6',
                'purpose' => 'sale',
                'type' => 'plot',
                'city' => 'lahore',
                'area' => 'dha-phase-6',
                'price' => 19500000,
                'negotiable' => true,
                'area_value' => 5,
                'area_unit' => 'marla',
                'bedrooms' => null,
                'bathrooms' => null,
                'plot_length' => 45,
                'plot_width' => 25,
                'is_corner_plot' => true,
                'has_boundary_wall' => false,
                'featured' => false,
                'address' => 'Phase 6, DHA, Lahore',
                'description' => 'Five marla corner plot with possession. Dimensions are 45 by 25 feet. Price is negotiable.',
                'amenities' => ['security', 'mosque-nearby'],
                'photos' => ['440731', '461960', '974314', '2219024'],
            ],
            [
                'title' => 'Furnished Flat for Rent in Gulberg',
                'purpose' => 'rent',
                'type' => 'flat',
                'city' => 'lahore',
                'area' => 'gulberg',
                'price' => 95000,
                'negotiable' => false,
                'area_value' => 6,
                'area_unit' => 'marla',
                'bedrooms' => 2,
                'bathrooms' => 2,
                'floors' => 1,
                'floor_number' => 3,
                'furnished' => 'full',
                'featured' => true,
                'address' => 'Gulberg III, Lahore',
                'description' => 'Two bedroom furnished flat on the 3rd floor. Monthly rent is PKR 95,000.',
                'amenities' => ['parking', 'electricity-backup', 'security', 'market-nearby'],
                'photos' => ['1643383', '271624', '1454806', '2029667', '1571453'],
            ],
            [
                'title' => 'Family House for Rent DHA Phase 6',
                'purpose' => 'rent',
                'type' => 'house',
                'city' => 'lahore',
                'area' => 'dha-phase-6',
                'price' => 185000,
                'negotiable' => true,
                'area_value' => 10,
                'area_unit' => 'marla',
                'bedrooms' => 4,
                'bathrooms' => 4,
                'floors' => 2,
                'floor_number' => null,
                'furnished' => 'semi',
                'featured' => false,
                'address' => 'Street 8, DHA Phase 6, Lahore',
                'description' => 'Semi furnished 10 marla house for rent, close to the commercial area.',
                'amenities' => ['parking', 'lawn', 'gas', 'water-supply', 'school-nearby'],
                'photos' => ['259588', '164558', '1029599', '1080721', '280232'],
            ],
            [
                'title' => 'Shop for Rent on Main Boulevard Gulberg',
                'purpose' => 'rent',
                'type' => 'shop',
                'city' => 'lahore',
                'area' => 'gulberg',
                'price' => 140000,
                'negotiable' => false,
                'area_value' => 450,
                'area_unit' => 'sqft',
                'bedrooms' => null,
                'bathrooms' => 1,
                'floors' => 1,
                'floor_number' => 0,
                'furnished' => 'none',
                'featured' => false,
                'address' => 'Main Boulevard, Gulberg, Lahore',
                'description' => 'Ground floor shop with frontage on Main Boulevard. Monthly rent is PKR 140,000.',
                'amenities' => ['electricity-backup', 'market-nearby', 'security'],
                'photos' => ['1488463', '1884581', '264507', '264636'],
            ],
            [
                'title' => 'Office for Rent in Johar Town',
                'purpose' => 'rent',
                'type' => 'office',
                'city' => 'lahore',
                'area' => 'johar-town',
                'price' => 160000,
                'negotiable' => true,
                'area_value' => 1200,
                'area_unit' => 'sqft',
                'bedrooms' => null,
                'bathrooms' => 2,
                'floors' => 1,
                'floor_number' => 2,
                'furnished' => 'semi',
                'featured' => false,
                'address' => 'Johar Town, Lahore',
                'description' => 'Semi furnished office on the 2nd floor, with two washrooms and backup power.',
                'amenities' => ['parking', 'electricity-backup', 'security'],
                'photos' => ['1170412', '380769', '1181406', '245240'],
            ],
            [
                'title' => 'Agricultural Land for Sale near Bahria Town',
                'purpose' => 'sale',
                'type' => 'land',
                'city' => 'lahore',
                'area' => 'bahria-town',
                'price' => 42000000,
                'negotiable' => true,
                'area_value' => 8,
                'area_unit' => 'kanal',
                'bedrooms' => null,
                'bathrooms' => null,
                'plot_length' => 180,
                'plot_width' => 120,
                'is_corner_plot' => false,
                'has_boundary_wall' => true,
                'featured' => false,
                'address' => 'Near Bahria Town, Lahore',
                'description' => 'Eight kanal land parcel with a boundary wall. Dimensions are 180 by 120 feet. Price is negotiable.',
                'amenities' => ['water-supply'],
                'photos' => ['974314', '461960', '440731', '2219024'],
            ],
        ];
    }
}
