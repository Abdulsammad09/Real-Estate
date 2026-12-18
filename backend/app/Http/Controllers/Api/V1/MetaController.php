<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\Amenity;
use App\Models\Area;
use App\Models\City;
use App\Models\PropertyType;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Cache;

class MetaController extends Controller
{
    public function propertyTypes(): JsonResponse
    {
        return response()->json([
            'data' => Cache::remember('meta.property-types', 3600, fn () => PropertyType::query()
                ->where('is_active', true)
                ->orderBy('sort_order')
                ->get()
                ->toArray()),
        ]);
    }

    public function amenities(): JsonResponse
    {
        return response()->json([
            'data' => Cache::remember('meta.amenities', 3600, fn () => Amenity::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get()
                ->toArray()),
        ]);
    }

    public function cities(): JsonResponse
    {
        return response()->json([
            'data' => Cache::remember('meta.cities', 3600, fn () => City::query()
                ->where('is_active', true)
                ->orderBy('name')
                ->get()
                ->toArray()),
        ]);
    }

    public function areas(City $city): JsonResponse
    {
        return response()->json([
            'data' => Area::query()
                ->where('city_id', $city->id)
                ->where('is_active', true)
                ->orderBy('name')
                ->get(),
        ]);
    }
}
