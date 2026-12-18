<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use App\Models\Area;
use App\Models\AreaRequest;
use App\Models\City;
use App\Models\PropertyType;
use App\Support\Slug;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Validation\Rule;

class MasterDataController extends Controller
{
    public function propertyTypes(): JsonResponse
    {
        return response()->json(['data' => PropertyType::query()->orderBy('sort_order')->get()]);
    }

    public function storePropertyType(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:property_types,slug'],
            'category' => ['required', Rule::in(['residential', 'commercial', 'plot'])],
            'icon' => ['nullable', 'string', 'max:80'],
            'is_active' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]);
        $data['slug'] = $data['slug'] ?? Slug::make($data['name']);

        return $this->created(PropertyType::query()->create($data));
    }

    public function updatePropertyType(Request $request, PropertyType $propertyType): JsonResponse
    {
        $propertyType->update($this->masterUpdate($request, 'property_types', $propertyType->id, [
            'category' => ['sometimes', Rule::in(['residential', 'commercial', 'plot'])],
            'icon' => ['nullable', 'string', 'max:80'],
            'sort_order' => ['sometimes', 'integer', 'min:0'],
        ]));
        $this->forgetMeta();

        return response()->json(['data' => $propertyType->fresh()]);
    }

    public function amenities(): JsonResponse
    {
        return response()->json(['data' => Amenity::query()->orderBy('name')->get()]);
    }

    public function storeAmenity(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:amenities,slug'],
            'group' => ['required', Rule::in(['main', 'facilities', 'nearby'])],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['slug'] = $data['slug'] ?? Slug::make($data['name']);

        return $this->created(Amenity::query()->create($data));
    }

    public function updateAmenity(Request $request, Amenity $amenity): JsonResponse
    {
        $amenity->update($this->masterUpdate($request, 'amenities', $amenity->id, [
            'group' => ['sometimes', Rule::in(['main', 'facilities', 'nearby'])],
        ]));
        $this->forgetMeta();

        return response()->json(['data' => $amenity->fresh()]);
    }

    public function cities(): JsonResponse
    {
        return response()->json(['data' => City::query()->orderBy('name')->get()]);
    }

    public function storeCity(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120', 'unique:cities,slug'],
            'province' => ['required', 'string', 'max:80'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['slug'] = $data['slug'] ?? Slug::make($data['name']);

        return $this->created(City::query()->create($data));
    }

    public function updateCity(Request $request, City $city): JsonResponse
    {
        $city->update($this->masterUpdate($request, 'cities', $city->id, [
            'province' => ['sometimes', 'string', 'max:80'],
        ]));
        $this->forgetMeta();

        return response()->json(['data' => $city->fresh()]);
    }

    public function areas(Request $request): JsonResponse
    {
        $areas = Area::query()
            ->with('city')
            ->when($request->integer('city_id'), fn ($query, int $cityId) => $query->where('city_id', $cityId))
            ->orderBy('name')
            ->get();

        return response()->json(['data' => $areas]);
    }

    public function storeArea(Request $request): JsonResponse
    {
        $data = $request->validate([
            'city_id' => ['required', 'exists:cities,id'],
            'parent_id' => ['nullable', 'exists:areas,id'],
            'name' => ['required', 'string', 'max:120'],
            'slug' => ['nullable', 'string', 'max:120'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['slug'] = $data['slug'] ?? Slug::make($data['name']);
        $this->assertAreaParent($data['city_id'], $data['parent_id'] ?? null);
        $this->assertAreaSlugFree((int) $data['city_id'], $data['slug']);

        return $this->created(Area::query()->create($data));
    }

    public function updateArea(Request $request, Area $area): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'slug' => ['sometimes', 'string', 'max:120'],
            'parent_id' => ['nullable', 'exists:areas,id'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $this->assertAreaParent($area->city_id, $data['parent_id'] ?? $area->parent_id, $area->id);
        if (isset($data['slug'])) {
            $this->assertAreaSlugFree($area->city_id, $data['slug'], $area->id);
        }
        $area->update($data);
        $this->forgetMeta();

        return response()->json(['data' => $area->fresh()]);
    }

    public function areaRequests(): JsonResponse
    {
        return response()->json([
            'data' => AreaRequest::query()->withoutTenant()->with('city')->latest('id')->get(),
        ]);
    }

    public function reviewAreaRequest(Request $request, int $areaRequest): JsonResponse
    {
        $record = AreaRequest::query()->withoutTenant()->findOrFail($areaRequest);
        if ($record->status !== 'pending') {
            return response()->json(['message' => 'This area request has already been reviewed.'], 422);
        }
        $data = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
            'review_note' => ['nullable', 'string', 'max:255'],
        ]);
        if ($data['status'] === 'rejected' && blank($data['review_note'] ?? null)) {
            return response()->json(['message' => 'A review note is required when rejecting an area request.'], 422);
        }

        $record->forceFill([
            'status' => $data['status'],
            'review_note' => $data['review_note'] ?? null,
            'reviewed_by' => $request->user()->id,
        ])->save();

        if ($data['status'] === 'approved') {
            Area::query()->firstOrCreate(
                ['city_id' => $record->city_id, 'slug' => Slug::make($record->name)],
                ['name' => $record->name, 'is_active' => true]
            );
        }

        $this->forgetMeta();

        return response()->json(['data' => $record->fresh()]);
    }

    private function created(Model $model): JsonResponse
    {
        $this->forgetMeta();

        return response()->json(['data' => $model], 201);
    }

    private function masterUpdate(Request $request, string $table, int $id, array $extra): array
    {
        return $request->validate([
            'name' => ['sometimes', 'string', 'max:120'],
            'slug' => ['sometimes', 'string', 'max:120', Rule::unique($table, 'slug')->ignore($id)],
            'is_active' => ['sometimes', 'boolean'],
            ...$extra,
        ]);
    }

    private function forgetMeta(): void
    {
        Cache::forget('meta.property-types');
        Cache::forget('meta.amenities');
        Cache::forget('meta.cities');
    }

    private function assertAreaParent(int $cityId, mixed $parentId, ?int $areaId = null): void
    {
        if ($parentId === null || $parentId === '') {
            return;
        }

        $parent = Area::query()->find($parentId);
        if (! $parent || (int) $parent->city_id !== $cityId || ($areaId !== null && (int) $parent->id === $areaId)) {
            abort(response()->json(['message' => 'The parent area must belong to the same city.'], 422));
        }
    }

    private function assertAreaSlugFree(int $cityId, string $slug, ?int $ignoreId = null): void
    {
        $exists = Area::query()
            ->where('city_id', $cityId)
            ->where('slug', $slug)
            ->when($ignoreId, fn ($query) => $query->where('id', '!=', $ignoreId))
            ->exists();

        if ($exists) {
            abort(response()->json(['message' => 'An area with this slug already exists in the city.'], 422));
        }
    }
}
