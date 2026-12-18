<?php

namespace App\Http\Requests\Panel;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class RequestCustomDomainRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isActive() === true && $this->user()?->isAgencyOwner() === true;
    }

    protected function prepareForValidation(): void
    {
        if ($this->has('custom_domain')) {
            $this->merge([
                'custom_domain' => strtolower((string) $this->input('custom_domain')),
            ]);
        }
    }

    public function rules(): array
    {
        $tenantId = $this->user()?->tenant_id;

        return [
            'custom_domain' => [
                'required',
                'string',
                'max:255',
                'regex:/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/',
                Rule::unique('tenants', 'custom_domain')->ignore($tenantId)->whereNull('deleted_at'),
            ],
        ];
    }
}
