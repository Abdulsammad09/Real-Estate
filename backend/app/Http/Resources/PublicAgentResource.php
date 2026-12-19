<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Str;

class PublicAgentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $slug = $this->slug ?: Str::slug($this->name);

        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $slug,
            'phone' => $this->phone,
            'whatsapp' => $this->whatsapp,
            'email' => $this->email,
            'city' => $this->city,
            'bio' => $this->bio,
            'years_experience' => $this->years_experience,
            'role' => $this->role,
        ];
    }
}
