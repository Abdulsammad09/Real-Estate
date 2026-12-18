<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\ReorderPropertyImagesRequest;
use App\Http\Requests\Panel\StorePropertyImageRequest;
use App\Http\Resources\PropertyImageResource;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Services\PropertyImageService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class PropertyImageController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private PropertyImageService $images) {}

    public function index(Property $property): AnonymousResourceCollection
    {
        $this->authorize('view', $property);

        return PropertyImageResource::collection($property->images()->orderBy('sort_order')->get());
    }

    public function store(StorePropertyImageRequest $request, Property $property): JsonResponse
    {
        $this->authorize('update', $property);

        $image = $this->images->store($property, $request->file('image'));

        return (new PropertyImageResource($image))->response()->setStatusCode(201);
    }

    public function reorder(ReorderPropertyImagesRequest $request, Property $property): AnonymousResourceCollection
    {
        $this->authorize('update', $property);
        $this->images->reorder($property, $request->validated('ids'));

        return PropertyImageResource::collection($property->images()->orderBy('sort_order')->get());
    }

    public function cover(Property $property, PropertyImage $image): PropertyImageResource
    {
        $this->authorize('update', $property);

        return new PropertyImageResource($this->images->setCover($property, $image));
    }

    public function destroy(Property $property, PropertyImage $image): JsonResponse
    {
        $this->authorize('update', $property);
        $this->images->delete($property, $image);

        return response()->json(['message' => 'Image deleted.']);
    }
}
