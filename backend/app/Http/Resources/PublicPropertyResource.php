<?php

namespace App\Http\Resources;

use App\Models\Property;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicPropertyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $this->relationLoaded('amenities') || $this->relationLoaded('agent');

        $payload = [
            'id' => $this->id,
            'reference_code' => $this->reference_code,
            'title' => $this->title,
            'slug' => $this->slug,
            'purpose' => $this->purpose,
            'property_type' => $this->whenLoaded('propertyType', fn () => $this->propertyType ? [
                'id' => $this->propertyType->id,
                'name' => $this->propertyType->name,
                'slug' => $this->propertyType->slug,
                'category' => $this->propertyType->category,
            ] : null),
            'city' => $this->whenLoaded('city', fn () => $this->city ? [
                'id' => $this->city->id,
                'name' => $this->city->name,
                'slug' => $this->city->slug,
            ] : null),
            'area' => $this->whenLoaded('area', fn () => $this->area ? [
                'id' => $this->area->id,
                'name' => $this->area->name,
                'slug' => $this->area->slug,
            ] : null),
            'address' => $this->address,
            'price' => $this->price,
            'price_negotiable' => $this->price_negotiable,
            'down_payment' => $this->down_payment,
            'installment_amount' => $this->installment_amount,
            'installment_count' => $this->installment_count,
            'documents' => \App\Support\PropertyDocuments::normalize($this->documents),
            'area_value' => $this->area_value,
            'area_unit' => $this->area_unit,
            'area_sqft' => $this->area_sqft,
            'bedrooms' => $this->bedrooms,
            'bathrooms' => $this->bathrooms,
            'floor_number' => $this->floor_number,
            'plot_length' => $this->plot_length,
            'plot_width' => $this->plot_width,
            'is_corner_plot' => $this->is_corner_plot,
            'has_boundary_wall' => $this->has_boundary_wall,
            'furnished' => $this->furnished,
            'status' => $this->status,
            'is_featured' => $this->is_featured,
            'agent_id' => $this->agent_id,
            'published_at' => $this->published_at,
            'cover_image' => $this->whenLoaded('images', function () {
                $cover = $this->images->firstWhere('is_cover', true) ?? $this->images->first();

                return $cover ? (new PropertyImageResource($cover))->resolve() : null;
            }),
            'images' => $this->whenLoaded('images', fn () => PropertyImageResource::collection($this->images->take(8))->resolve()),
        ];

        if (! $detail) {
            return $payload;
        }

        return array_merge($payload, [
            'description' => $this->description,
            'address' => $this->address,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'floors' => $this->floors,
            'year_built' => $this->year_built,
            'possession' => $this->possession,
            'views_count' => $this->views_count,
            'video_url' => $this->video_url,
            'video_file_url' => $this->video_path ? app(\App\Support\GdImageProcessor::class)->url($this->video_path) : null,
            'inquiry_enabled' => $this->status === Property::STATUS_PUBLISHED,
            'agent' => $this->whenLoaded('agent', fn () => $this->agent ? [
                'id' => $this->agent->id,
                'name' => $this->agent->name,
                'phone' => $this->agent->phone,
            ] : null),
            'amenities' => $this->whenLoaded('amenities', fn () => $this->amenities->map(fn ($amenity) => [
                'id' => $amenity->id,
                'name' => $amenity->name,
                'slug' => $amenity->slug,
                'group' => $amenity->group,
            ])->values()),
            'images' => PropertyImageResource::collection($this->whenLoaded('images')),
            'price_history' => $this->priceHistories()->get(['price', 'recorded_at'])->map(fn ($row) => [
                'price' => $row->price,
                'recorded_at' => $row->recorded_at,
            ])->values(),
            'reviews' => $this->reviews()->where('status', 'approved')->latest('id')->get(['id', 'name', 'rating', 'body', 'created_at'])->map(fn ($review) => [
                'id' => $review->id,
                'name' => $review->name,
                'rating' => $review->rating,
                'body' => $review->body,
                'created_at' => $review->created_at,
            ])->values(),
        ]);
    }
}
