<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class PublicCmsPageResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'title' => $this->title,
            'slug' => $this->slug,
            'content' => $this->content,
            'show_in_menu' => $this->show_in_menu,
            'sort_order' => $this->sort_order,
            'meta_title' => $this->meta_title ?: $this->title,
            'meta_description' => $this->meta_description,
        ];
    }
}
