<?php

namespace App\Services;

use App\Models\CmsPage;
use App\Models\Tenant;
use App\Support\HtmlSanitizer;
use App\Support\Slug;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Validation\ValidationException;

class CmsPageService
{
    public function __construct(private TenantContext $tenantContext) {}

    public function seedDefaults(Tenant $tenant): void
    {
        foreach ($this->defaults() as $page) {
            $exists = CmsPage::withoutTenant()
                ->where('tenant_id', $tenant->id)
                ->where('slug', $page['slug'])
                ->exists();

            if ($exists) {
                continue;
            }

            $record = new CmsPage($page);
            $record->tenant_id = $tenant->id;
            $record->save();
        }
    }

    public function listForPanel(): Collection
    {
        return CmsPage::query()
            ->orderBy('sort_order')
            ->orderBy('id')
            ->get();
    }

    public function create(array $data): CmsPage
    {
        $page = new CmsPage($this->normalized($data));
        $page->tenant_id = $this->tenantId();
        $page->save();

        TenantCache::bump($page->tenant_id);

        return $page->fresh();
    }

    public function update(CmsPage $page, array $data): CmsPage
    {
        $page->fill($this->normalized($data, $page));
        $page->save();

        TenantCache::bump($page->tenant_id);

        return $page->fresh();
    }

    public function delete(CmsPage $page): void
    {
        $tenantId = $page->tenant_id;
        $page->delete();
        TenantCache::bump($tenantId);
    }

    public function menuPages(): array
    {
        $tenant = $this->publicTenant();

        if ($tenant->status === Tenant::STATUS_PENDING) {
            return [];
        }

        return TenantCache::remember('site.cms.menu', 60, function () {
            return CmsPage::query()
                ->where('is_published', true)
                ->where('show_in_menu', true)
                ->orderBy('sort_order')
                ->orderBy('id')
                ->get(['title', 'slug', 'show_in_menu', 'sort_order'])
                ->map(fn (CmsPage $page) => [
                    'title' => $page->title,
                    'slug' => $page->slug,
                    'show_in_menu' => $page->show_in_menu,
                    'sort_order' => $page->sort_order,
                ])
                ->values()
                ->all();
        });
    }

    public function publicPage(string $slug): CmsPage
    {
        $tenant = $this->publicTenant();

        if ($tenant->status === Tenant::STATUS_PENDING) {
            abort(404, 'Coming soon');
        }

        $slug = Slug::make($slug);

        if ($slug === '' || in_array($slug, config('saas.reserved_cms_slugs', []), true)) {
            abort(404, 'Page not found');
        }

        $payload = TenantCache::remember('site.cms.page.'.$slug, 60, function () use ($slug) {
            $page = CmsPage::query()
                ->where('slug', $slug)
                ->where('is_published', true)
                ->first();

            return $page?->only([
                'id',
                'tenant_id',
                'title',
                'slug',
                'content',
                'is_published',
                'show_in_menu',
                'sort_order',
                'meta_title',
                'meta_description',
            ]);
        });

        abort_if($payload === null, 404, 'Page not found');

        $page = new CmsPage($payload);
        $page->id = $payload['id'];
        $page->exists = true;

        return $page;
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function defaults(): array
    {
        return [
            [
                'title' => 'About Us',
                'slug' => 'about',
                'content' => '<p>We help people buy, sell, and rent property with clear listings and local advice.</p>',
                'is_published' => true,
                'show_in_menu' => true,
                'sort_order' => 1,
                'meta_title' => 'About Us',
                'meta_description' => 'Learn more about this agency.',
            ],
            [
                'title' => 'Privacy Policy',
                'slug' => 'privacy',
                'content' => '<p>We use inquiry details only to respond to your property request. We do not sell personal information.</p>',
                'is_published' => true,
                'show_in_menu' => true,
                'sort_order' => 2,
                'meta_title' => 'Privacy Policy',
                'meta_description' => 'How this agency handles personal information.',
            ],
            [
                'title' => 'Terms',
                'slug' => 'terms',
                'content' => '<p>Listings are provided for information. Availability and prices can change without notice.</p>',
                'is_published' => true,
                'show_in_menu' => true,
                'sort_order' => 3,
                'meta_title' => 'Terms',
                'meta_description' => 'Terms for using this agency website.',
            ],
        ];
    }

    private function normalized(array $data, ?CmsPage $page = null): array
    {
        if (array_key_exists('content', $data)) {
            $data['content'] = HtmlSanitizer::clean($data['content'] ?? '');
        }

        if (array_key_exists('slug', $data) && is_string($data['slug'])) {
            $data['slug'] = Slug::make($data['slug']);
        }

        if ($page === null) {
            $data['is_published'] = (bool) ($data['is_published'] ?? true);
            $data['show_in_menu'] = (bool) ($data['show_in_menu'] ?? false);
            $data['sort_order'] = (int) ($data['sort_order'] ?? 0);
        }

        return $data;
    }

    private function publicTenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        return $tenant;
    }

    private function tenantId(): int
    {
        $tenantId = $this->tenantContext->id();

        if ($tenantId === null) {
            throw ValidationException::withMessages([
                'tenant' => ['Website not found'],
            ]);
        }

        return $tenantId;
    }
}
