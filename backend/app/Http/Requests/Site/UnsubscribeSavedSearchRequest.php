<?php

namespace App\Http\Requests\Site;

use Illuminate\Foundation\Http\FormRequest;

class UnsubscribeSavedSearchRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'token' => ['required', 'string', 'max:64'],
        ];
    }

    public function messages(): array
    {
        return [
            'token.required' => 'This unsubscribe link is missing its token.',
        ];
    }
}
