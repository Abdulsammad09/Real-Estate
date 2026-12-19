<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;

class StorePropertyVideoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $max = (int) config('media.video_max_upload_kb', 51200);

        return [
            'video' => ['required', 'file', 'max:'.$max],
        ];
    }

    public function messages(): array
    {
        return [
            'video.required' => 'Choose a video to upload.',
            'video.max' => 'The video may not be larger than 50 MB.',
        ];
    }
}
