<?php

namespace App\Http\Requests\Panel;

use App\Support\Typography;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateSettingsRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isActive() === true && $this->user()?->isAgencyOwner() === true;
    }

    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:120'],
            'primary_color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'secondary_color' => ['nullable', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'phone' => ['nullable', 'string', 'max:32'],
            'whatsapp' => ['nullable', 'string', 'max:32'],
            'email' => ['nullable', 'email', 'max:120'],
            'address' => ['nullable', 'string', 'max:255'],
            'about_text' => ['nullable', 'string', 'max:2000'],
            'facebook' => ['nullable', 'url', 'max:255'],
            'instagram' => ['nullable', 'url', 'max:255'],
            'logo' => ['nullable', 'image', 'max:2048'],
            'heading_font' => ['nullable', 'string', Rule::in(Typography::keys())],
            'body_font' => ['nullable', 'string', Rule::in(Typography::keys())],
            'enabled_property_type_ids' => ['nullable', 'array'],
            'enabled_property_type_ids.*' => ['integer', 'exists:property_types,id'],
            'property_types_submitted' => ['sometimes', 'boolean'],
            'sms_alerts_enabled' => ['sometimes', 'boolean'],
            'whatsapp_lead_notice' => ['sometimes', 'boolean'],
            'google_analytics_id' => ['nullable', 'string', 'max:32', 'regex:/^$|^G-[A-Z0-9]+$/i'],
            'google_site_verification' => ['nullable', 'string', 'max:100', 'regex:/^$|^[A-Za-z0-9_-]+$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'heading_font.in' => 'Choose a heading font from the list.',
            'body_font.in' => 'Choose a body font from the list.',
            'google_analytics_id.regex' => 'Enter a Google Analytics measurement ID that starts with G-.',
            'google_site_verification.regex' => 'Enter the Search Console verification token only.',
        ];
    }
}
