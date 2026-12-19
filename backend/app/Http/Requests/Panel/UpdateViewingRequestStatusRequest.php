<?php

namespace App\Http\Requests\Panel;

use App\Models\ViewingRequest;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateViewingRequestStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'status' => ['required', Rule::in([
                ViewingRequest::STATUS_CONFIRMED,
                ViewingRequest::STATUS_RESCHEDULED,
                ViewingRequest::STATUS_DECLINED,
            ])],
            'scheduled_at' => [
                Rule::requiredIf($this->input('status') === ViewingRequest::STATUS_RESCHEDULED),
                'nullable',
                'date',
            ],
            'agency_note' => ['nullable', 'string', 'max:2000'],
        ];
    }

    public function messages(): array
    {
        return [
            'scheduled_at.required' => 'Choose the new visit time.',
        ];
    }
}
