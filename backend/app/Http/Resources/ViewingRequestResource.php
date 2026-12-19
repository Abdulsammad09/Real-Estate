<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class ViewingRequestResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'property_id' => $this->property_id,
            'property' => $this->whenLoaded('property', fn () => $this->property ? [
                'id' => $this->property->id,
                'title' => $this->property->title,
                'reference_code' => $this->property->reference_code,
                'slug' => $this->property->slug,
            ] : null),
            'agent_id' => $this->agent_id,
            'agent' => $this->whenLoaded('agent', fn () => $this->agent ? [
                'id' => $this->agent->id,
                'name' => $this->agent->name,
            ] : null),
            'name' => $this->name,
            'phone' => $this->phone,
            'email' => $this->email,
            'preferred_at' => $this->preferred_at,
            'scheduled_at' => $this->scheduled_at,
            'message' => $this->message,
            'status' => $this->status,
            'agency_note' => $this->agency_note,
            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
