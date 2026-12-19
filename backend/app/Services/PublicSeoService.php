<?php

namespace App\Services;

use App\Models\Area;
use App\Models\Property;
use App\Models\PropertyImage;
use App\Models\PropertyType;
use App\Models\Tenant;
use App\Support\GdImageProcessor;
use App\Support\CanonicalUrl;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Storage;

class PublicSeoService
{
    public const SEO_PURPOSES = [
        'buy' => 'sale',
        'rent' => 'rent',
    ];

    public const RESERVED_PAGE_SLUGS = [
        'buy',
        'rent',
        'properties',
        'property',
        'panel',
        'admin',
        'contact',
        'plots',
        'cities',
        'city',
        'blog',
        'sitemap.xml',
        'robots.txt',
    ];

    public function __construct(
        private TenantContext $tenantContext,
        private CanonicalUrl $canonicalUrl,
        private PublicLocationService $locations,
        private BlogPostService $blogPosts,
    ) {}

    public function tenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        return $tenant;
    }

    public function payload(): array
    {
        $tenant = $this->tenant();

        if ($tenant->status === Tenant::STATUS_PENDING) {
            return [
                'coming_soon' => true,
                'robots' => 'noindex',
                'canonical_host' => $this->canonicalUrl->host($tenant),
                'canonical_base_url' => $this->canonicalUrl->base($tenant),
                'data' => [
                    'settings' => $this->settingsPayload($tenant),
                    'urls' => [],
                ],
            ];
        }

        $key = 'tenant.'.$tenant->id.'.v'.TenantCache::version($tenant->id).'.site.seo';

        return Cache::remember($key, 60, function () use ($tenant) {
            $fresh = $tenant->fresh() ?? $tenant;

            return [
                'coming_soon' => false,
                'robots' => 'index',
                'canonical_host' => $this->canonicalUrl->host($fresh),
                'canonical_base_url' => $this->canonicalUrl->base($fresh),
                'data' => [
                    'settings' => $this->settingsPayload($fresh),
                    'urls' => $this->urls($fresh),
                ],
            ];
        });
    }

    /**
     * @return list<array{path: string, loc: string, lastmod: ?string, changefreq: string, priority: float}>
     */
    public function urls(Tenant $tenant): array
    {
        $urls = [
            $this->entry($tenant, '/', $tenant->updated_at, 'daily', 1.0),
            $this->entry($tenant, '/properties', $tenant->updated_at, 'daily', 0.9),
            $this->entry($tenant, '/plots', $tenant->updated_at, 'daily', 0.8),
            $this->entry($tenant, '/agents', $tenant->updated_at, 'weekly', 0.6),
            $this->entry($tenant, '/mortgage', $tenant->updated_at, 'monthly', 0.4),
            $this->entry($tenant, '/contact', $tenant->updated_at, 'monthly', 0.5),
            $this->entry($tenant, '/blog', $tenant->updated_at, 'weekly', 0.6),
        ];

        foreach ($this->seoLandingEntries($tenant) as $entry) {
            $urls[] = $entry;
        }

        foreach ($this->locations->sitemapPaths() as $location) {
            $urls[] = $this->entry($tenant, $location['path'], $location['lastmod'], 'daily', 0.8);
        }

        $listings = Property::query()
            ->whereIn('status', [
                Property::STATUS_PUBLISHED,
                Property::STATUS_SOLD,
                Property::STATUS_RENTED,
            ])
            ->orderByDesc('updated_at')
            ->orderByDesc('id')
            ->get(['slug', 'updated_at']);

        foreach ($listings as $listing) {
            $urls[] = $this->entry(
                $tenant,
                '/property/'.$listing->slug,
                $listing->updated_at,
                'weekly',
                0.8,
            );
        }

        foreach ($this->cmsEntries($tenant) as $entry) {
            $urls[] = $entry;
        }

        foreach ($this->blogPosts->sitemapPosts() as $post) {
            $urls[] = $this->entry($tenant, '/blog/'.$post['slug'], $post['updated_at'], 'weekly', 0.5);
        }

        return $urls;
    }

    /**
     * @return list<array{path: string, loc: string, lastmod: ?string, changefreq: string, priority: float}>
     */
    private function seoLandingEntries(Tenant $tenant): array
    {
        $rows = Property::query()
            ->where('status', Property::STATUS_PUBLISHED)
            ->selectRaw('purpose, property_type_id, area_id, MAX(updated_at) as lastmod')
            ->groupBy('purpose', 'property_type_id', 'area_id')
            ->get();

        if ($rows->isEmpty()) {
            return [];
        }

        $types = PropertyType::query()
            ->whereIn('id', $rows->pluck('property_type_id')->filter()->unique())
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $areas = Area::query()
            ->whereIn('id', $rows->pluck('area_id')->filter()->unique())
            ->where('is_active', true)
            ->get()
            ->keyBy('id');

        $entries = [];
        $purposeLastmod = [];
        $typeLastmod = [];

        foreach (self::SEO_PURPOSES as $seoPurpose => $listingPurpose) {
            $purposeRows = $rows->where('purpose', $listingPurpose);
            if ($purposeRows->isEmpty()) {
                continue;
            }

            $purposeLastmod[$seoPurpose] = $purposeRows->max('lastmod');
            $entries[] = $this->entry($tenant, '/'.$seoPurpose, $purposeLastmod[$seoPurpose], 'daily', 0.9);

            foreach ($purposeRows->groupBy('property_type_id') as $typeId => $typeRows) {
                $type = $types[$typeId] ?? null;
                if ($type === null) {
                    continue;
                }

                $typeKey = $seoPurpose.'/'.$type->slug;
                $typeLastmod[$typeKey] = $typeRows->max('lastmod');
                $entries[] = $this->entry($tenant, '/'.$typeKey, $typeLastmod[$typeKey], 'daily', 0.8);

                foreach ($typeRows as $row) {
                    $area = $row->area_id ? ($areas[$row->area_id] ?? null) : null;
                    if ($area === null) {
                        continue;
                    }

                    $entries[] = $this->entry(
                        $tenant,
                        '/'.$typeKey.'/'.$area->slug,
                        $row->lastmod,
                        'daily',
                        0.7,
                    );
                }
            }
        }

        return $entries;
    }

    /**
     * @return list<array{path: string, loc: string, lastmod: ?string, changefreq: string, priority: float}>
     */
    private function cmsEntries(Tenant $tenant): array
    {
        if (! class_exists(\App\Models\CmsPage::class) || ! Schema::hasTable('cms_pages')) {
            return [];
        }

        $pages = \App\Models\CmsPage::query()
            ->where('is_published', true)
            ->orderBy('slug')
            ->get(['slug', 'updated_at']);

        $entries = [];

        foreach ($pages as $page) {
            $slug = (string) $page->slug;
            if ($slug === '' || in_array($slug, self::RESERVED_PAGE_SLUGS, true)) {
                continue;
            }

            $entries[] = $this->entry(
                $tenant,
                '/'.$slug,
                $page->updated_at,
                'monthly',
                0.4,
            );
        }

        return $entries;
    }

    /**
     * @return array{path: string, loc: string, lastmod: ?string, changefreq: string, priority: float}
     */
    private function entry(Tenant $tenant, string $path, mixed $lastmod, string $changefreq, float $priority): array
    {
        return [
            'path' => $path,
            'loc' => $this->canonicalUrl->absolute($tenant, $path),
            'lastmod' => $this->formatLastmod($lastmod),
            'changefreq' => $changefreq,
            'priority' => $priority,
        ];
    }

    private function formatLastmod(mixed $value): ?string
    {
        if ($value === null || $value === '') {
            return null;
        }

        try {
            return \Illuminate\Support\Carbon::parse($value)->toAtomString();
        } catch (\Throwable) {
            return null;
        }
    }

    private function shareImageUrl(Tenant $tenant): ?string
    {
        if ($tenant->logo_path) {
            return Storage::disk('public')->url($tenant->logo_path);
        }

        $image = PropertyImage::query()
            ->whereHas('property', fn ($query) => $query->where('status', Property::STATUS_PUBLISHED))
            ->orderByDesc('is_cover')
            ->orderBy('sort_order')
            ->orderBy('id')
            ->first();

        if ($image === null) {
            return null;
        }

        return app(GdImageProcessor::class)->url($image->medium_path ?: $image->path);
    }

    private function settingsPayload(Tenant $tenant): array
    {
        $settings = $tenant->settings ?? [];

        return [
            'name' => $tenant->name,
            'subdomain' => $tenant->subdomain,
            'custom_domain' => in_array($tenant->custom_domain_status, ['verified', 'live'], true) ? $tenant->custom_domain : null,
            'status' => $tenant->status,
            'logo_url' => $tenant->logo_path ? Storage::disk('public')->url($tenant->logo_path) : null,
            'share_image_url' => $this->shareImageUrl($tenant),
            'phone' => $tenant->phone,
            'email' => $tenant->email,
            'address' => $tenant->address,
            'about_text' => $settings['about_text'] ?? null,
            'facebook' => $settings['facebook'] ?? null,
            'instagram' => $settings['instagram'] ?? null,
            'google_site_verification' => $settings['google_site_verification'] ?? null,
        ];
    }
}
