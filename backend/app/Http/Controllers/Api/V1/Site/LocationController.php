<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Services\PublicLocationService;
use Illuminate\Http\JsonResponse;

class LocationController extends Controller
{
    public function __construct(private PublicLocationService $locations) {}

    public function index(): JsonResponse
    {
        return response()->json($this->locations->index());
    }

    public function city(string $city): JsonResponse
    {
        return response()->json($this->locations->city($city));
    }

    public function area(string $city, string $area): JsonResponse
    {
        return response()->json($this->locations->area($city, $area));
    }
}
