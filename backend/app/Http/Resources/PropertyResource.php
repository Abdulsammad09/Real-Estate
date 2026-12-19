<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'tenant_id' => $this->tenant_id,
            'tenant' => $this->whenLoaded('tenant', fn () => $this->tenant ? [
                'id' => $this->tenant->id,
                'name' => $this->tenant->name,
                'subdomain' => $this->tenant->subdomain,
            ] : null),
            'reference_code' => $this->reference_code,
            'title' => $this->title,
            'slug' => $this->slug,
            'description' => $this->description,
            'purpose' => $this->purpose,
            'property_type_id' => $this->property_type_id,
            'property_type' => $this->whenLoaded('propertyType', fn () => [
                'id' => $this->propertyType->id,
                'name' => $this->propertyType->name,
                'slug' => $this->propertyType->slug,
                'category' => $this->propertyType->category,
            ]),
            'city_id' => $this->city_id,
            'city' => $this->whenLoaded('city', fn () => $this->city ? [
                'id' => $this->city->id,
                'name' => $this->city->name,
                'slug' => $this->city->slug,
            ] : null),
            'area_id' => $this->area_id,
            'area' => $this->whenLoaded('area', fn () => $this->area ? [
                'id' => $this->area->id,
                'name' => $this->area->name,
                'slug' => $this->area->slug,
            ] : null),
            'address' => $this->address,
            'latitude' => $this->latitude,
            'longitude' => $this->longitude,
            'price' => $this->price,
            'price_negotiable' => $this->price_negotiable,
            'area_value' => $this->area_value,
            'area_unit' => $this->area_unit,
            'area_sqft' => $this->area_sqft,
            'bedrooms' => $this->bedrooms,
            'bathrooms' => $this->bathrooms,
            'floors' => $this->floors,
            'floor_number' => $this->floor_number,
            'plot_length' => $this->plot_length,
            'plot_width' => $this->plot_width,
            'is_corner_plot' => $this->is_corner_plot,
            'has_boundary_wall' => $this->has_boundary_wall,
            'year_built' => $this->year_built,
            'furnished' => $this->furnished,
            'possession' => $this->possession,
            'status' => $this->status,
            'is_featured' => $this->is_featured,
            'featured_starts_at' => $this->featured_starts_at,
            'featured_ends_at' => $this->featured_ends_at,
            'down_payment' => $this->down_payment,
            'installment_amount' => $this->installment_amount,
            'installment_count' => $this->installment_count,
            'commission_amount' => $this->commission_amount,
            'commission_note' => $this->commission_note,
            'documents' => \App\Support\PropertyDocuments::normalize($this->documents),
            'agent_id' => $this->agent_id,
            'agent' => $this->whenLoaded('agent', fn () => $this->agent ? [
                'id' => $this->agent->id,
                'name' => $this->agent->name,
            ] : null),
            'views_count' => $this->views_count,
            'video_url' => $this->video_url,
            'video_file_url' => $this->video_path ? app(\App\Support\GdImageProcessor::class)->url($this->video_path) : null,
            'published_at' => $this->published_at,
            'amenities' => $this->whenLoaded('amenities', fn () => $this->amenities->map(fn ($amenity) => [
                'id' => $amenity->id,
                'name' => $amenity->name,
                'slug' => $amenity->slug,
                'group' => $amenity->group,
            ])->values()),
            'images' => PropertyImageResource::collection($this->whenLoaded('images')),
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
