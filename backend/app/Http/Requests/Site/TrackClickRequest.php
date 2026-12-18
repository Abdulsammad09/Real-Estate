<?php

namespace App\Http\Requests\Site;

use App\Models\TrackEvent;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class TrackClickRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'type' => ['required', Rule::in(TrackEvent::TYPES)],
            'property_id' => ['nullable', 'integer'],
        ];
    }

    public function messages(): array
    {
        return [
            'type.required' => 'Choose a click type.',
            'type.in' => 'Click type must be whatsapp_click or call_click.',
        ];
    }
}
