<?php

namespace App\Http\Requests\Panel;

use App\Models\CmsPage;
use App\Support\Slug;
use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class UpdateCmsPageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->exists('slug')) {
            return;
        }

        $raw = $this->input('slug') ?: $this->input('title');
        if (! is_string($raw) || $raw === '') {
            return;
        }

        $this->merge([
            'slug' => Slug::make($raw),
            'requested_slug' => strtolower(trim((string) $this->input('slug'))),
        ]);
    }

    public function rules(): array
    {
        $tenantId = app(TenantContext::class)->id();
        $page = $this->route('cmsPage');
        $pageId = $page instanceof CmsPage ? $page->id : $page;

        return [
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:180',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('cms_pages', 'slug')
                    ->where(fn ($query) => $query->where('tenant_id', $tenantId))
                    ->ignore($pageId),
            ],
            'content' => ['nullable', 'string'],
            'is_published' => ['sometimes', 'boolean'],
            'show_in_menu' => ['sometimes', 'boolean'],
            'sort_order' => ['sometimes', 'integer', 'min:0', 'max:9999'],
            'meta_title' => ['nullable', 'string', 'max:180'],
            'meta_description' => ['nullable', 'string', 'max:300'],
        ];
    }

    public function withValidator(Validator $validator): void
    {
        $validator->after(function (Validator $validator): void {
            if (! $this->exists('slug')) {
                return;
            }

            $reserved = config('saas.reserved_cms_slugs', []);
            $slug = (string) $this->input('slug');
            $requested = (string) $this->input('requested_slug');
            if (in_array($slug, $reserved, true) || in_array($requested, $reserved, true)) {
                $validator->errors()->add('slug', 'This slug is reserved for a product page.');
            }
        });
    }

    public function messages(): array
    {
        return [
            'slug.unique' => 'This slug is already used by another page.',
            'slug.regex' => 'Use a lowercase slug with letters, numbers, and hyphens.',
        ];
    }
}
