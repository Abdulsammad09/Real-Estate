<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class SignupSubdomainRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('subdomain')) {
            $this->merge([
                'subdomain' => strtolower(trim((string) $this->input('subdomain'))),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'subdomain' => [
                'required',
                'string',
                'max:63',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::notIn(config('saas.reserved_subdomains')),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'subdomain.regex' => 'Use lowercase letters, numbers, and hyphens only.',
            'subdomain.not_in' => 'This subdomain is reserved.',
        ];
    }
}
