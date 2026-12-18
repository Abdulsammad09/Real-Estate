<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PlanResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'price_monthly' => $this->price_monthly,
            'price_yearly' => $this->price_yearly,
            'max_listings' => $this->max_listings,
            'max_agents' => $this->max_agents,
            'max_images_per_listing' => $this->max_images_per_listing,
            'custom_domain_allowed' => $this->custom_domain_allowed,
            'is_active' => $this->is_active,
            'sort_order' => $this->sort_order,
        ];
    }
}
