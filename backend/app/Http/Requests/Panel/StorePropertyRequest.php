<?php

namespace App\Http\Requests\Panel;

use App\Models\Area;
use App\Models\PropertyType;
use App\Models\User;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class StorePropertyRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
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
            'latitude' => ['nullable', 'numeric', 'between:-90,90'],
            'longitude' => ['nullable', 'numeric', 'between:-180,180'],
            'price' => [$publishing ? 'required' : 'nullable', 'integer', 'min:0'],
            'price_negotiable' => ['sometimes', 'boolean'],
            'area_value' => [$publishing ? 'required' : 'nullable', 'numeric', 'min:0'],
            'area_unit' => [$publishing ? 'required' : 'nullable', Rule::in(['marla', 'kanal', 'sqft', 'sqyd'])],
            'bedrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'bathrooms' => ['nullable', 'integer', 'min:0', 'max:50'],
            'floors' => ['nullable', 'integer', 'min:0', 'max:50'],
            'year_built' => ['nullable', 'integer', 'min:1800', 'max:2100'],
            'furnished' => ['nullable', Rule::in(['none', 'semi', 'full'])],
            'possession' => ['nullable', Rule::in(['ready', 'under_construction'])],
            'status' => ['sometimes', Rule::in(['draft', 'published'])],
            'is_featured' => ['sometimes', 'boolean'],
            'agent_id' => ['nullable', 'integer', 'exists:users,id'],
            'amenity_ids' => ['sometimes', 'array'],
            'amenity_ids.*' => ['integer', 'exists:amenities,id'],
            'video_url' => ['nullable', 'url', 'max:255'],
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
