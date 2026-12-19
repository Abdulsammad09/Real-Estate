<?php

namespace App\Http\Requests\Panel;

use App\Models\Area;
use App\Models\PropertyType;
use App\Models\User;
use App\Rules\YoutubeUrl;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function messages(): array
    {
        return [
            'latitude.required_with' => 'Enter the latitude and longitude together.',
            'longitude.required_with' => 'Enter the latitude and longitude together.',
            'latitude.between' => 'Latitude must be between -90 and 90.',
            'longitude.between' => 'Longitude must be between -180 and 180.',
        ];
    }

    public function rules(): array
    {
        $publishing = $this->input('status') === 'published';

        return [
            'title' => ['required', 'string', 'max:180'],
            'description' => ['nullable', 'string'],
            'purpose' => ['required', Rule::in(['sale', 'rent'])],
            'property_type_id' => ['required', 'exists:property_types,id'],
            'city_id' => [$publishing ? 'required' : 'nullable', 'exists:cities,id'],
            'area_id' => [$publishing ? 'required' : 'nullable', 'exists:areas,id'],
            'address' => ['nullable', 'string', 'max:255'],
            'latitude' => ['nullable', 'numeric', 'between:-90,90', 'required_with:longitude'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180', 'required_with:latitude'],
            'price' => [$publishing ? 'required' : 'nullable', 'integer', 'min:0'],
            'price_negotiable' => ['sometimes', 'boolean'],
            'area_value' => [$publishing ? 'required' : 'nullable', 'numeric', 'min:0'],
            'area_unit' => [$publishing ? 'required' : 'nullable', Rule::in(['marla', 'kanal', 'sqft', 'sqyd'])],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'bathrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'floors' => ['nullable', 'integer', 'min:0', 'max:50'],
            'floor_number' => ['nullable', 'integer', 'min:0', 'max:200'],
            'plot_length' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'plot_width' => ['nullable', 'numeric', 'min:0', 'max:10000'],
            'is_corner_plot' => ['sometimes', 'boolean'],
            'has_boundary_wall' => ['sometimes', 'boolean'],
            'year_built' => ['nullable', 'integer', 'min:1800', 'max:2100'],
            'furnished' => ['nullable', Rule::in(['none', 'semi', 'full'])],
            'possession' => ['nullable', Rule::in(['ready', 'under_construction'])],
            'status' => ['sometimes', Rule::in(['draft', 'published'])],
            'is_featured' => ['sometimes', 'boolean'],
            'agent_id' => ['nullable', 'integer', 'exists:users,id'],
            'amenity_ids' => ['sometimes', 'array'],
            'amenity_ids.*' => ['integer', 'exists:amenities,id'],
            'video_url' => ['nullable', 'url', 'max:255', new YoutubeUrl],
            'featured_starts_at' => ['nullable', 'date'],
            'featured_ends_at' => ['nullable', 'date', 'after_or_equal:featured_starts_at'],
            'down_payment' => ['nullable', 'integer', 'min:0'],
            'installment_amount' => ['nullable', 'integer', 'min:0'],
            'installment_count' => ['nullable', 'integer', 'min:1', 'max:360'],
            'commission_amount' => ['nullable', 'integer', 'min:0'],
            'commission_note' => ['nullable', 'string', 'max:255'],
            'documents' => ['nullable', 'array'],
            'documents.allotment' => ['sometimes', 'boolean'],
            'documents.transfer' => ['sometimes', 'boolean'],
            'documents.registry' => ['sometimes', 'boolean'],
            'documents.possession_letter' => ['sometimes', 'boolean'],
            'documents.noc' => ['sometimes', 'boolean'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            $this->validateLocation($validator);
            $this->validateAgent($validator);
        });
    }

    protected function validateLocation(Validator $validator): void
    {
        if (! $this->filled('area_id') || ! $this->filled('city_id')) {
            return;
        }

        $area = Area::query()->find($this->integer('area_id'));
        if ($area && (int) $area->city_id !== $this->integer('city_id')) {
            $validator->errors()->add('area_id', 'The selected area does not belong to the selected city.');
        }
    }

    protected function validateAgent(Validator $validator): void
    {
        if (! $this->filled('agent_id')) {
            return;
        }

        $agent = User::query()->find($this->integer('agent_id'));
        $user = $this->user();

        if (! $agent || (int) $agent->tenant_id !== (int) $user?->tenant_id) {
            $validator->errors()->add('agent_id', 'The selected agent does not belong to this agency.');
        }

        if ($user?->isAgent() && $this->integer('agent_id') !== (int) $user->id) {
            $validator->errors()->add('agent_id', 'Agents can only assign properties to themselves.');
        }
    }

    public function propertyType(): ?PropertyType
    {
        return PropertyType::query()->find($this->integer('property_type_id'));
    }
}
