<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DuplicateListingCheckRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'address' => ['required', 'string', 'max:255'],
            'price' => ['required', 'integer', 'min:0'],
            'area_value' => ['required', 'numeric', 'min:0'],
            'area_unit' => ['required', Rule::in(['marla', 'kanal', 'sqft', 'sqyd'])],
            'ignore_id' => ['nullable', 'integer'],
        ];
    }
}
