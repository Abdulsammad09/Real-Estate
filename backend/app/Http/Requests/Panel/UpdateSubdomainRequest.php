<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSubdomainRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isActive() === true && $this->user()?->isAgencyOwner() === true;
    }

    public function rules(): array
    {
        $tenantId = $this->user()?->tenant_id;

        return [
            'subdomain' => [
                'required',
                'string',
                'max:63',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::notIn(config('saas.reserved_subdomains')),
                Rule::unique('tenants', 'subdomain')->ignore($tenantId)->whereNull('deleted_at'),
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
