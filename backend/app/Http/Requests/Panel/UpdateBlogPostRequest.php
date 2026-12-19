<?php

namespace App\Http\Requests\Panel;

use App\Support\Slug;
use App\Support\TenantContext;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateBlogPostRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()?->isActive() === true && $this->user()?->isAgencyOwner() === true;
    }

    protected function prepareForValidation(): void
    {
        if (! $this->exists('slug') && ! $this->exists('title')) {
            return;
        }

        $raw = $this->input('slug') ?: $this->input('title');
        if (! is_string($raw) || $raw === '') {
            return;
        }

        $this->merge(['slug' => Slug::make($raw)]);
    }

    public function rules(): array
    {
        $tenantId = app(TenantContext::class)->id();
        $postId = $this->route('blogPost')?->id ?? $this->route('blogPost');

        return [
            'title' => ['sometimes', 'required', 'string', 'max:180'],
            'slug' => [
                'sometimes',
                'required',
                'string',
                'max:180',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                Rule::unique('blog_posts', 'slug')
                    ->where(fn ($query) => $query->where('tenant_id', $tenantId))
                    ->ignore($postId),
            ],
            'excerpt' => ['nullable', 'string', 'max:300'],
            'content' => ['nullable', 'string'],
            'is_published' => ['sometimes', 'boolean'],
            'meta_title' => ['nullable', 'string', 'max:180'],
            'meta_description' => ['nullable', 'string', 'max:300'],
        ];
    }

    public function messages(): array
    {
        return [
            'slug.unique' => 'This slug is already used by another post.',
            'slug.regex' => 'Use a lowercase slug with letters, numbers, and hyphens.',
        ];
    }
}
