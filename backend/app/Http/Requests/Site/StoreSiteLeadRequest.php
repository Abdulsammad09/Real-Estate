<?php

namespace App\Http\Requests\Site;

use App\Models\Lead;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreSiteLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:120'],
            'message' => ['nullable', 'string', 'max:2000'],
            'property_id' => ['nullable', 'integer'],
            'source' => ['sometimes', Rule::in(Lead::SOURCES)],
            'website' => ['nullable', 'string', 'max:120'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required' => 'Enter your name.',
            'phone.required' => 'Enter your phone number.',
        ];
    }
}
