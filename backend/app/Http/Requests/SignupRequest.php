<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class SignupRequest extends FormRequest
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

        if ($this->has('email')) {
            $this->merge([
                'email' => strtolower(trim((string) $this->input('email'))),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'agency_name' => ['required', 'string', 'max:160'],
            'owner_name' => ['required', 'string', 'max:120'],
            'phone' => ['required', 'string', 'max:32'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'subdomain' => [
                'required',
                'string',
                'max:63',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::notIn(config('saas.reserved_subdomains')),
                Rule::unique('tenants', 'subdomain')->whereNull('deleted_at'),
            ],
            'plan_id' => ['required', 'integer', Rule::exists('plans', 'id')->where('is_active', true)],
            'billing_cycle' => ['sometimes', Rule::in(['monthly', 'yearly'])],
            'method' => ['sometimes', Rule::in(['bank_transfer', 'jazzcash', 'easypaisa', 'cash', 'other'])],
            'reference_no' => ['nullable', 'string', 'max:120'],
            'proof' => ['nullable', 'image', 'max:2048'],
        ];
    }

    public function messages(): array
    {
        return [
            'email.unique' => 'This email is already used by another account.',
            'password.min' => 'The password must be at least 8 characters.',
            'password.confirmed' => 'The password confirmation does not match.',
            'subdomain.regex' => 'Use lowercase letters, numbers, and hyphens only.',
            'subdomain.not_in' => 'This subdomain is reserved.',
            'subdomain.unique' => 'This subdomain is already taken.',
            'plan_id.exists' => 'Choose an active plan.',
        ];
    }
}
