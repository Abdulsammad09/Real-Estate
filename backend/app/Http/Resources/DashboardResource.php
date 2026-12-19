<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class DashboardResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'listings' => $this->resource['listings'],
            'new_leads' => $this->resource['new_leads'],
            'leads' => $this->resource['leads'],
            'plan_usage' => $this->resource['plan_usage'],
            'subscription_ends_at' => $this->resource['subscription_ends_at'],
        ];
    }
}
