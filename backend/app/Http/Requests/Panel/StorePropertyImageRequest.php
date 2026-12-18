<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;

class StorePropertyImageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        $max = (int) config('media.max_upload_kb', 5120);

        return [
            'image' => ['required', 'file', 'max:'.$max],
        ];
    }

    public function messages(): array
    {
        return [
            'image.required' => 'Choose an image to upload.',
            'image.max' => 'The image may not be larger than 5 MB.',
        ];
    }
}
