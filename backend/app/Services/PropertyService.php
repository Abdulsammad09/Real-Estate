<?php

namespace App\Services;

use App\Models\Property;
use App\Models\PropertyCounter;
use App\Models\PropertyType;
use App\Models\Tenant;
use App\Models\User;
use App\Support\AreaConverter;
use App\Support\Slug;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class PropertyService
{
    public function __construct(
        private TenantContext $tenantContext,
        private PlanLimitService $planLimits,
    ) {}

    public function create(User $user, array $data): Property
    {
        $tenant = $this->tenant();
        $status = $data['status'] ?? Property::STATUS_DRAFT;

        if ($status === Property::STATUS_PUBLISHED) {
            $this->assertCanPublish($tenant, null);
        }

        return DB::transaction(function () use ($user, $data, $tenant, $status) {
            $property = new Property($this->attributes($user, $data, $status));
            $property->tenant_id = $tenant->id;
            $property->reference_code = $this->nextReference($tenant->id);
            $property->slug = $this->uniqueSlug($tenant->id, $data['title']);
            $property->save();
            $this->syncAmenities($property, $data['amenity_ids'] ?? []);
            TenantCache::bump($tenant->id);

            return $property->fresh($this->relations());
        });
    }

    public function update(Property $property, User $user, array $data): Property
    {
        return DB::transaction(function () use ($property, $user, $data) {
            $property->fill($this->attributes($user, $data, $property->status, $property));
            if (isset($data['title']) && $data['title'] !== $property->getOriginal('title')) {
                $property->slug = $this->uniqueSlug($property->tenant_id, $data['title'], $property->id);
            }
            $property->save();

            if (array_key_exists('amenity_ids', $data)) {
                $this->syncAmenities($property, $data['amenity_ids'] ?? []);
            }

            TenantCache::bump($property->tenant_id);

            return $property->fresh($this->relations());
        });
    }

    public function changeStatus(Property $property, string $status): Property
    {
        $this->assertStatusAllowed($property, $status);

        $enteringCounted = in_array($status, Property::COUNTED_STATUSES, true) && ! $property->countsTowardPlan();
        if ($status === Property::STATUS_PUBLISHED || $enteringCounted) {
            $this->assertReadyToPublish($property);
        }
        if ($enteringCounted) {
            $this->assertCanPublish($this->tenant(), $property);
        }

        $property->status = $status;
        if ($status === Property::STATUS_PUBLISHED && $property->published_at === null) {
            $property->published_at = now();
        }
        $property->save();
        TenantCache::bump($property->tenant_id);

        return $property->fresh($this->relations());
    }

    public function toggleFeatured(Property $property): Property
    {
        $property->is_featured = ! $property->is_featured;
        $property->save();
        TenantCache::bump($property->tenant_id);

        return $property->fresh($this->relations());
    }

    public function duplicate(Property $property, User $user): Property
    {
        $copy = $property->replicate(['reference_code', 'slug', 'published_at', 'views_count']);
        $copy->title = $property->title.' (Copy)';
        $copy->status = Property::STATUS_DRAFT;
        $copy->is_featured = false;
        $copy->views_count = 0;
        $copy->published_at = null;
        $copy->agent_id = $user->isAgent() ? $user->id : $property->agent_id;

        return DB::transaction(function () use ($copy, $property) {
            $copy->reference_code = $this->nextReference($property->tenant_id);
            $copy->slug = $this->uniqueSlug($property->tenant_id, $copy->title);
            $copy->save();
            $this->syncAmenities($copy, $property->amenities()->pluck('amenities.id')->all());
            TenantCache::bump($property->tenant_id);

            return $copy->fresh($this->relations());
        });
    }

    public function delete(Property $property): void
    {
        $property->slug = $property->slug.'-deleted-'.$property->id;
        $property->save();
        $property->delete();
        TenantCache::bump($property->tenant_id);
    }

    public function relations(): array
    {
        return ['propertyType', 'city', 'area', 'agent', 'amenities', 'images'];
    }

    private function attributes(User $user, array $data, string $status, ?Property $existing = null): array
    {
        $typeId = $data['property_type_id'] ?? $existing?->property_type_id;
        $type = $typeId ? PropertyType::query()->find($typeId) : null;
        $plot = $type?->category === 'plot';

        $areaValue = array_key_exists('area_value', $data) ? $data['area_value'] : $existing?->area_value;
        $areaUnit = array_key_exists('area_unit', $data) ? $data['area_unit'] : $existing?->area_unit;

        $agentId = $data['agent_id'] ?? $existing?->agent_id ?? $user->id;
        if ($user->isAgent()) {
            $agentId = $user->id;
        }

        $attributes = [
            'title' => $data['title'] ?? $existing?->title,
            'description' => $data['description'] ?? $existing?->description,
            'purpose' => $data['purpose'] ?? $existing?->purpose,
            'property_type_id' => $typeId,
            'city_id' => array_key_exists('city_id', $data) ? $data['city_id'] : $existing?->city_id,
            'area_id' => array_key_exists('area_id', $data) ? $data['area_id'] : $existing?->area_id,
            'address' => array_key_exists('address', $data) ? $data['address'] : $existing?->address,
            'latitude' => array_key_exists('latitude', $data) ? $data['latitude'] : $existing?->latitude,
            'longitude' => array_key_exists('longitude', $data) ? $data['longitude'] : $existing?->longitude,
            'price' => array_key_exists('price', $data) ? $data['price'] : $existing?->price,
            'price_negotiable' => $data['price_negotiable'] ?? $existing?->price_negotiable ?? false,
            'area_value' => $areaValue,
            'area_unit' => $areaUnit,
            'area_sqft' => ($areaValue !== null && $areaUnit) ? AreaConverter::toSqft($areaValue, $areaUnit) : null,
            'bedrooms' => $plot ? null : (array_key_exists('bedrooms', $data) ? $data['bedrooms'] : $existing?->bedrooms),
            'bathrooms' => $plot ? null : (array_key_exists('bathrooms', $data) ? $data['bathrooms'] : $existing?->bathrooms),
            'floors' => $plot ? null : (array_key_exists('floors', $data) ? $data['floors'] : $existing?->floors),
            'year_built' => array_key_exists('year_built', $data) ? $data['year_built'] : $existing?->year_built,
            'furnished' => $plot ? null : (array_key_exists('furnished', $data) ? $data['furnished'] : $existing?->furnished),
            'possession' => array_key_exists('possession', $data) ? $data['possession'] : $existing?->possession,
            'status' => $status,
            'is_featured' => $data['is_featured'] ?? $existing?->is_featured ?? false,
            'agent_id' => $agentId,
            'video_url' => array_key_exists('video_url', $data) ? $data['video_url'] : $existing?->video_url,
        ];

        if ($status === Property::STATUS_PUBLISHED && ($existing?->published_at === null)) {
            $attributes['published_at'] = now();
        }

        return $attributes;
    }

    private function syncAmenities(Property $property, array $amenityIds): void
    {
        $sync = [];
        foreach (array_unique($amenityIds) as $amenityId) {
            $sync[$amenityId] = ['tenant_id' => $property->tenant_id];
        }
        $property->amenities()->sync($sync);
    }

    private function nextReference(int $tenantId): string
    {
        $counter = PropertyCounter::query()->lockForUpdate()->find($tenantId);
        if (! $counter) {
            PropertyCounter::query()->create(['tenant_id' => $tenantId, 'next_number' => 1]);
            $counter = PropertyCounter::query()->lockForUpdate()->findOrFail($tenantId);
        }

        $number = $counter->next_number;
        $counter->next_number = $number + 1;
        $counter->save();

        return 'PRP-'.str_pad((string) $number, 5, '0', STR_PAD_LEFT);
    }

    private function uniqueSlug(int $tenantId, string $title, ?int $ignoreId = null): string
    {
        $base = Slug::make($title) ?: 'property';
        $slug = $base;
        $suffix = 2;

        while (
            Property::query()
                ->where('tenant_id', $tenantId)
                ->where('slug', $slug)
                ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
                ->exists()
        ) {
            $slug = $base.'-'.$suffix;
            $suffix++;
        }

        return $slug;
    }

    private function assertCanPublish(Tenant $tenant, ?Property $property): void
    {
        if ($tenant->status !== Tenant::STATUS_ACTIVE) {
            throw ValidationException::withMessages([
                'status' => ['Activate the agency before publishing a listing.'],
            ]);
        }

        if ($property?->countsTowardPlan()) {
            return;
        }

        if (! $this->planLimits->canAddListing($tenant)) {
            throw ValidationException::withMessages([
                'status' => [$this->planLimits->listingLimitMessage($tenant)],
            ]);
        }
    }

    private function assertReadyToPublish(Property $property): void
    {
        $missing = [];
        foreach (['city_id', 'area_id', 'price', 'area_value', 'area_unit'] as $field) {
            if ($property->{$field} === null || $property->{$field} === '') {
                $missing[$field] = ['This field is required before publishing.'];
            }
        }

        if ($missing !== []) {
            throw ValidationException::withMessages($missing);
        }
    }

    private function assertStatusAllowed(Property $property, string $status): void
    {
        if ($status === Property::STATUS_SOLD && $property->purpose !== 'sale') {
            throw ValidationException::withMessages([
                'status' => ['Only a sale listing can be marked sold.'],
            ]);
        }

        if ($status === Property::STATUS_RENTED && $property->purpose !== 'rent') {
            throw ValidationException::withMessages([
                'status' => ['Only a rent listing can be marked rented.'],
            ]);
        }
    }

    private function tenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        return $tenant;
    }
}
