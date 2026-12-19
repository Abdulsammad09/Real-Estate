<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\StorePropertyVideoRequest;
use App\Http\Resources\PropertyResource;
use App\Models\Property;
use App\Services\PropertyVideoService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;

class PropertyVideoController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private PropertyVideoService $videos) {}

    public function store(StorePropertyVideoRequest $request, Property $property): PropertyResource
    {
        $this->authorize('update', $property);

        return new PropertyResource($this->videos->store($property, $request->file('video')));
    }

    public function destroy(Property $property): JsonResponse
    {
        $this->authorize('update', $property);
        $this->videos->delete($property);

        return response()->json(['message' => 'Video deleted.']);
    }
}
