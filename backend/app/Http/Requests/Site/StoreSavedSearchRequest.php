<?php

namespace App\Http\Requests\Site;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSavedSearchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'email' => ['required', 'email', 'max:120'],
            'website' => ['nullable', 'string', 'max:120'],
            'filters' => ['nullable', 'array'],
            'filters.purpose' => ['sometimes', Rule::in(['sale', 'rent'])],
            'filters.type' => ['sometimes', 'string', 'max:120'],
            'filters.property_type' => ['sometimes', 'string', 'max:120'],
            'filters.property_type_id' => ['sometimes', 'integer'],
            'filters.category' => ['sometimes', Rule::in(['residential', 'commercial', 'plot'])],
            'filters.corner' => ['sometimes'],
            'filters.city' => ['sometimes', 'string', 'max:120'],
            'filters.city_id' => ['sometimes', 'integer'],
            'filters.area' => ['sometimes', 'string', 'max:120'],
            'filters.area_id' => ['sometimes', 'integer'],
            'filters.min_price' => ['sometimes', 'integer', 'min:0'],
            'filters.max_price' => ['sometimes', 'integer', 'min:0'],
            'filters.min_area' => ['sometimes', 'numeric', 'min:0'],
            'filters.max_area' => ['sometimes', 'numeric', 'min:0'],
            'filters.area_unit' => ['sometimes', Rule::in(['marla', 'kanal', 'sqft', 'sqyd'])],
            'filters.bedrooms' => ['sometimes', 'integer', 'min:0', 'max:50'],
            'filters.bathrooms' => ['sometimes', 'integer', 'min:0', 'max:50'],
            'filters.furnished' => ['sometimes', Rule::in(['none', 'semi', 'full'])],
            'filters.featured' => ['sometimes'],
            'filters.keyword' => ['sometimes', 'string', 'max:180'],
            'filters.q' => ['sometimes', 'string', 'max:180'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.required' => 'Enter your email address.',
            'email.email' => 'Enter a valid email address.',
        ];
    }
}
