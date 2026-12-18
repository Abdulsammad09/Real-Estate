<?php

namespace App\Http\Resources;

use App\Support\GdImageProcessor;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PropertyImageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $processor = app(GdImageProcessor::class);

        return [
            'id' => $this->id,
            'path' => $this->path,
            'thumb_path' => $this->thumb_path,
            'medium_path' => $this->medium_path,
            'url' => $processor->url($this->path),
            'thumb_url' => $processor->url($this->thumb_path),
            'medium_url' => $processor->url($this->medium_path),
            'sort_order' => $this->sort_order,
            'is_cover' => $this->is_cover,
        ];
    }
}
