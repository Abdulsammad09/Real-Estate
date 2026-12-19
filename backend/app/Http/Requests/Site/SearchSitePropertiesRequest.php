<?php

namespace App\Http\Requests\Site;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SearchSitePropertiesRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'purpose' => ['sometimes', Rule::in(['sale', 'rent'])],
            'type' => ['sometimes', 'string', 'max:120'],
            'property_type' => ['sometimes', 'string', 'max:120'],
            'property_type_id' => ['sometimes', 'integer'],
            'category' => ['sometimes', Rule::in(['residential', 'commercial', 'plot'])],
            'corner' => ['sometimes', 'boolean'],
            'city' => ['sometimes', 'string', 'max:120'],
            'city_id' => ['sometimes', 'integer'],
            'area' => ['sometimes', 'string', 'max:120'],
            'area_id' => ['sometimes', 'integer'],
            'min_price' => ['sometimes', 'integer', 'min:0'],
            'max_price' => ['sometimes', 'integer', 'min:0'],
            'min_area' => ['sometimes', 'numeric', 'min:0'],
            'max_area' => ['sometimes', 'numeric', 'min:0'],
            'area_unit' => ['sometimes', Rule::in(['marla', 'kanal', 'sqft', 'sqyd'])],
            'bedrooms' => ['sometimes', 'integer', 'min:0', 'max:50'],
            'bathrooms' => ['sometimes', 'integer', 'min:0', 'max:50'],
            'furnished' => ['sometimes', Rule::in(['none', 'semi', 'full'])],
            'featured' => ['sometimes'],
            'keyword' => ['sometimes', 'string', 'max:180'],
            'q' => ['sometimes', 'string', 'max:180'],
            'sort' => ['sometimes', Rule::in(['newest', 'price_asc', 'price_desc'])],
            'page' => ['sometimes', 'integer', 'min:1'],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:48'],
        ];
    }
}
