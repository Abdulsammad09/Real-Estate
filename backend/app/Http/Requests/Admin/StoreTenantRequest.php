<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:160'],
            'slug' => ['required', 'string', 'max:80', 'alpha_dash', Rule::unique('tenants', 'slug')->whereNull('deleted_at')],
            'subdomain' => ['required', 'string', 'max:80', 'alpha_dash', Rule::notIn(config('saas.reserved_subdomains')), Rule::unique('tenants', 'subdomain')->whereNull('deleted_at')],
            'email' => ['nullable', 'email'],
            'phone' => ['nullable', 'string', 'max:32'],
            'status' => ['sometimes', Rule::in(['pending', 'active', 'suspended', 'expired', 'cancelled'])],
            'owner_name' => ['nullable', 'string', 'max:160'],
            'owner_email' => ['nullable', 'email', 'max:160', Rule::unique('users', 'email')],
            'owner_password' => ['nullable', 'string', 'min:8', 'required_with:owner_email'],
        ];
    }
}
