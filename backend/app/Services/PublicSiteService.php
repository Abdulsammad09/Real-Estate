<?php

namespace App\Services;

use App\Http\Resources\PublicAgentResource;
use App\Http\Resources\PublicPropertyResource;
use App\Models\Area;
use App\Models\City;
use App\Models\Property;
use App\Models\PropertyType;
use App\Models\Tenant;
use App\Models\User;
use App\Support\AreaConverter;
use App\Support\TenantCache;
use App\Support\TenantContext;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Storage;

class PublicSiteService
{
    public const FEATURED_HOME_LIMIT = 8;

    public const LATEST_HOME_LIMIT = 8;

    public const SIMILAR_LIMIT = 6;

    public function __construct(private TenantContext $tenantContext) {}

    public function tenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        abort_if($tenant === null, 404, 'Website not found');

        return $tenant;
    }

    public function isComingSoon(?Tenant $tenant = null): bool
    {
        $tenant ??= $this->tenant();

        return $tenant->status === Tenant::STATUS_PENDING;
    }

    public function comingSoonPayload(Tenant $tenant): array
    {
        return [
            'coming_soon' => true,
            'message' => 'Coming soon',
            'robots' => 'noindex',
            'data' => [
                'name' => $tenant->name,
                'logo_url' => $this->logoUrl($tenant),
                'primary_color' => $tenant->primary_color,
                'secondary_color' => $tenant->secondary_color,
            ],
        ];
    }

    public function assertListingsVisible(): void
    {
        if ($this->isComingSoon()) {
            abort(404, 'Coming soon');
        }
    }

    public function settings(): array
    {
        $tenant = $this->tenant();

        if ($this->isComingSoon($tenant)) {
            return $this->comingSoonPayload($tenant);
        }

        return TenantCache::remember('site.settings', 60, fn () => [
            'coming_soon' => false,
            'robots' => 'index',
            'data' => $this->settingsPayload($tenant->fresh() ?? $tenant),
        ]);
    }

    public function home(): array
    {
        $tenant = $this->tenant();

        if ($this->isComingSoon($tenant)) {
            return $this->comingSoonPayload($tenant);
        }

        return TenantCache::remember('site.home', 60, function () use ($tenant) {
            $featured = $this->publishedQuery()
                ->currentlyFeatured()
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->limit(self::FEATURED_HOME_LIMIT)
                ->get();

            $latest = $this->publishedQuery()
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->limit(self::LATEST_HOME_LIMIT)
                ->get();

            $plots = $this->publishedQuery()
                ->whereHas('propertyType', fn (Builder $query) => $query->where('category', 'plot'))
                ->orderByDesc('published_at')
                ->orderByDesc('id')
                ->limit(6)
                ->get();

            return [
                'coming_soon' => false,
                'robots' => 'index',
                'data' => [
                    'settings' => $this->settingsPayload($tenant->fresh() ?? $tenant),
                    'featured' => PublicPropertyResource::collection($featured)->resolve(),
                    'latest' => PublicPropertyResource::collection($latest)->resolve(),
                    'plots' => PublicPropertyResource::collection($plots)->resolve(),
                    'counts_by_type' => $this->countsByType(),
                    'counts_by_area' => $this->countsByArea(),
                ],
            ];
        });
    }

    public function matchesPublishedSearch(Property $property, array $filters): bool
    {
        $query = Property::query()
            ->whereKey($property->id)
            ->where('status', Property::STATUS_PUBLISHED);

        $this->applyFilters($query, $filters);

        return $query->exists();
    }

    public function shortlist(array $ids): array
    {
        $this->assertListingsVisible();

        $ids = array_values(array_unique(array_filter(array_map('intval', $ids))));
        if ($ids === []) {
            return [];
        }

        $listings = Property::query()
            ->with($this->cardRelations())
            ->whereIn('id', $ids)
            ->whereIn('status', [
                Property::STATUS_PUBLISHED,
                Property::STATUS_SOLD,
                Property::STATUS_RENTED,
            ])
            ->get()
            ->sortBy(fn (Property $property) => array_search($property->id, $ids, true))
            ->values();

        return PublicPropertyResource::collection($listings)->resolve();
    }

    public function search(array $filters): array
    {
        $this->assertListingsVisible();

        $suffix = 'site.search.'.sha1(json_encode($this->normalizedFilters($filters)));

        return TenantCache::remember($suffix, 60, function () use ($filters) {
            $query = $this->publishedQuery();
            $this->applyFilters($query, $filters);
            $this->applySort($query, $filters['sort'] ?? 'newest');

            $page = $query->paginate((int) ($filters['per_page'] ?? 12))->withQueryString();

            return PublicPropertyResource::collection($page)->response()->getData(true);
        });
    }

    public function detail(string $slug, Request $request): Property
    {
        $this->assertListingsVisible();

        $property = Property::query()
            ->with($this->detailRelations())
            ->where('slug', $slug)
            ->whereIn('status', [
                Property::STATUS_PUBLISHED,
                Property::STATUS_SOLD,
                Property::STATUS_RENTED,
            ])
            ->first();

        abort_if($property === null, 404, 'Property not found');

        $this->recordView($property, $request);

        return $property->fresh($this->detailRelations()) ?? $property;
    }

    public function similar(string $slug): array
    {
        $this->assertListingsVisible();

        $property = Property::query()
            ->where('slug', $slug)
            ->whereIn('status', [
                Property::STATUS_PUBLISHED,
                Property::STATUS_SOLD,
                Property::STATUS_RENTED,
            ])
            ->first();

        abort_if($property === null, 404, 'Property not found');

        return TenantCache::remember('site.similar.'.$property->id, 60, function () use ($property) {
            $items = $this->similarQuery($property)
                ->where('property_type_id', $property->property_type_id)
                ->where('city_id', $property->city_id)
                ->limit(self::SIMILAR_LIMIT)
                ->get();

            if ($items->count() < self::SIMILAR_LIMIT && $property->city_id) {
                $cityQuery = $this->similarQuery($property)->where('city_id', $property->city_id);
                if ($items->isNotEmpty()) {
                    $cityQuery->whereNotIn('id', $items->pluck('id'));
                }
                $items = $items->concat($cityQuery->limit(self::SIMILAR_LIMIT - $items->count())->get());
            }

            if ($items->count() < self::SIMILAR_LIMIT) {
                $fallbackQuery = $this->similarQuery($property);
                if ($items->isNotEmpty()) {
                    $fallbackQuery->whereNotIn('id', $items->pluck('id'));
                }
                $items = $items->concat($fallbackQuery->limit(self::SIMILAR_LIMIT - $items->count())->get());
            }

            return PublicPropertyResource::collection($items)->resolve();
        });
    }

    private function similarQuery(Property $property): Builder
    {
        return $this->publishedQuery()
            ->where('id', '!=', $property->id)
            ->where('purpose', $property->purpose)
            ->orderByDesc('published_at')
            ->orderByDesc('id');
    }

    public function agents(): array
    {
        $this->assertListingsVisible();
        $tenant = $this->tenant();

        return TenantCache::remember('site.agents', 60, function () use ($tenant) {
            $agents = User::query()
                ->where('tenant_id', $tenant->id)
                ->whereIn('role', [User::ROLE_AGENCY_OWNER, User::ROLE_AGENT])
                ->where('status', User::STATUS_ACTIVE)
                ->orderBy('name')
                ->get();

            return PublicAgentResource::collection($agents)->resolve();
        });
    }

    public function agent(int $id): array
    {
        $this->assertListingsVisible();
        $tenant = $this->tenant();

        $agent = User::query()
            ->where('tenant_id', $tenant->id)
            ->whereIn('role', [User::ROLE_AGENCY_OWNER, User::ROLE_AGENT])
            ->where('status', User::STATUS_ACTIVE)
            ->where('id', $id)
            ->first();

        abort_if($agent === null, 404, 'Agent not found');

        $properties = $this->publishedQuery()
            ->where('agent_id', $agent->id)
            ->orderByDesc('published_at')
            ->orderByDesc('id')
            ->get();

        return [
            'agent' => (new PublicAgentResource($agent))->resolve(),
            'properties' => PublicPropertyResource::collection($properties)->resolve(),
        ];
    }

    public function cardRelations(): array
    {
        return ['propertyType', 'city', 'area', 'images'];
    }

    public function detailRelations(): array
    {
        return ['propertyType', 'city', 'area', 'agent', 'amenities', 'images'];
    }

    private function settingsPayload(Tenant $tenant): array
    {
        $settings = $tenant->settings ?? [];

        return [
            'name' => $tenant->name,
            'subdomain' => $tenant->subdomain,
            'custom_domain' => in_array($tenant->custom_domain_status, ['verified', 'live'], true) ? $tenant->custom_domain : null,
            'status' => $tenant->status,
            'logo_url' => $this->logoUrl($tenant),
            'primary_color' => $tenant->primary_color,
            'secondary_color' => $tenant->secondary_color,
            'phone' => $tenant->phone,
            'whatsapp' => $tenant->whatsapp,
            'email' => $tenant->email,
            'address' => $tenant->address,
            'about_text' => $settings['about_text'] ?? null,
            'facebook' => $settings['facebook'] ?? null,
            'instagram' => $settings['instagram'] ?? null,
            'heading_font' => \App\Support\Typography::heading($settings),
            'body_font' => \App\Support\Typography::body($settings),
            'heading_font_family' => \App\Support\Typography::family(\App\Support\Typography::heading($settings)),
            'body_font_family' => \App\Support\Typography::family(\App\Support\Typography::body($settings)),
            'heading_font_google' => \App\Support\Typography::google(\App\Support\Typography::heading($settings)),
            'body_font_google' => \App\Support\Typography::google(\App\Support\Typography::body($settings)),
            'enabled_property_type_ids' => array_values(array_map('intval', $settings['enabled_property_type_ids'] ?? [])),
            'watermark_enabled' => (bool) ($settings['watermark_enabled'] ?? false),
            'show_powered_by' => (bool) ($settings['show_powered_by'] ?? true),
            'menu_pages' => [],
            'neighborhoods' => array_values($settings['neighborhoods'] ?? []),
            'city_images' => $settings['city_images'] ?? [],
            'google_analytics_id' => $settings['google_analytics_id'] ?? null,
            'google_site_verification' => $settings['google_site_verification'] ?? null,
        ];
    }

    private function publishedQuery(): Builder
    {
        return Property::query()
            ->with($this->cardRelations())
            ->where('status', Property::STATUS_PUBLISHED);
    }

    private function applyFilters(Builder $query, array $filters): void
    {
        if (! empty($filters['purpose'])) {
            $query->where('purpose', $filters['purpose']);
        }

        $type = $filters['property_type_id'] ?? $filters['type'] ?? $filters['property_type'] ?? null;
        if ($type !== null && $type !== '') {
            $typeId = $this->resolveTypeId($type);
            $query->where('property_type_id', $typeId ?? 0);
        }

        if (! empty($filters['category'])) {
            $query->whereHas('propertyType', fn (Builder $typeQuery) => $typeQuery->where('category', $filters['category']));
        }

        if (array_key_exists('corner', $filters) && $filters['corner'] !== null && $filters['corner'] !== '') {
            $query->where('is_corner_plot', filter_var($filters['corner'], FILTER_VALIDATE_BOOLEAN));
        }

        $city = $filters['city_id'] ?? $filters['city'] ?? null;
        if ($city !== null && $city !== '') {
            $cityId = $this->resolveCityId($city);
            $query->where('city_id', $cityId ?? 0);
        }

        $area = $filters['area_id'] ?? $filters['area'] ?? null;
        if ($area !== null && $area !== '') {
            $areaId = $this->resolveAreaId($area, is_numeric($city) ? (int) $city : $this->resolveCityId($city));
            $query->where('area_id', $areaId ?? 0);
        }

        if (isset($filters['min_price'])) {
            $query->where('price', '>=', (int) $filters['min_price']);
        }

        if (isset($filters['max_price'])) {
            $query->where('price', '<=', (int) $filters['max_price']);
        }

        $unit = $filters['area_unit'] ?? 'sqft';
        if (isset($filters['min_area'])) {
            $query->where('area_sqft', '>=', AreaConverter::toSqft($filters['min_area'], $unit));
        }
        if (isset($filters['max_area'])) {
            $query->where('area_sqft', '<=', AreaConverter::toSqft($filters['max_area'], $unit));
        }

        if (isset($filters['bedrooms'])) {
            $query->where('bedrooms', '>=', (int) $filters['bedrooms']);
        }

        if (isset($filters['bathrooms'])) {
            $query->where('bathrooms', '>=', (int) $filters['bathrooms']);
        }

        if (! empty($filters['furnished'])) {
            $query->where('furnished', $filters['furnished']);
        }

        if (array_key_exists('featured', $filters) && $filters['featured'] !== null && $filters['featured'] !== '') {
            if (filter_var($filters['featured'], FILTER_VALIDATE_BOOLEAN)) {
                $query->currentlyFeatured();
            } else {
                $query->where('is_featured', false);
            }
        }

        $keyword = $filters['keyword'] ?? $filters['q'] ?? null;
        if (is_string($keyword) && $keyword !== '') {
            $query->where(function (Builder $inner) use ($keyword) {
                $inner->where('title', 'like', '%'.$keyword.'%')
                    ->orWhere('description', 'like', '%'.$keyword.'%')
                    ->orWhere('reference_code', 'like', '%'.$keyword.'%')
                    ->orWhere('address', 'like', '%'.$keyword.'%');
            });
        }
    }

    private function applySort(Builder $query, string $sort): void
    {
        match ($sort) {
            'price_asc' => $query->orderBy('price')->orderByDesc('id'),
            'price_desc' => $query->orderByDesc('price')->orderByDesc('id'),
            default => $query->orderByDesc('published_at')->orderByDesc('id'),
        };
    }

    private function resolveTypeId(mixed $value): ?int
    {
        if (is_numeric($value)) {
            return PropertyType::query()->where('id', (int) $value)->where('is_active', true)->value('id');
        }

        return PropertyType::query()->where('slug', (string) $value)->where('is_active', true)->value('id');
    }

    private function resolveCityId(mixed $value): ?int
    {
        if ($value === null || $value === '') {
            return null;
        }

        if (is_numeric($value)) {
            return City::query()->where('id', (int) $value)->where('is_active', true)->value('id');
        }

        return City::query()->where('slug', (string) $value)->where('is_active', true)->value('id');
    }

    private function resolveAreaId(mixed $value, ?int $cityId): ?int
    {
        if (is_numeric($value)) {
            return Area::query()->where('id', (int) $value)->where('is_active', true)->value('id');
        }

        return Area::query()
            ->where('slug', (string) $value)
            ->when($cityId, fn (Builder $query) => $query->where('city_id', $cityId))
            ->where('is_active', true)
            ->value('id');
    }

    private function countsByType(): array
    {
        $rows = Property::query()
            ->where('status', Property::STATUS_PUBLISHED)
            ->selectRaw('property_type_id, COUNT(*) as listings_count')
            ->groupBy('property_type_id')
            ->get();

        $types = PropertyType::query()->whereIn('id', $rows->pluck('property_type_id'))->get()->keyBy('id');

        return $rows
            ->map(fn (Property $row) => [
                'id' => $row->property_type_id,
                'name' => $types[$row->property_type_id]->name ?? null,
                'slug' => $types[$row->property_type_id]->slug ?? null,
                'count' => (int) $row->listings_count,
            ])
            ->values()
            ->all();
    }

    private function countsByArea(): array
    {
        $rows = Property::query()
            ->where('status', Property::STATUS_PUBLISHED)
            ->whereNotNull('area_id')
            ->selectRaw('area_id, COUNT(*) as listings_count')
            ->groupBy('area_id')
            ->get();

        $areas = Area::query()->with('city')->whereIn('id', $rows->pluck('area_id'))->get()->keyBy('id');

        return $rows
            ->map(fn (Property $row) => [
                'id' => $row->area_id,
                'name' => $areas[$row->area_id]->name ?? null,
                'slug' => $areas[$row->area_id]->slug ?? null,
                'city_slug' => $areas[$row->area_id]->city->slug ?? null,
                'city_name' => $areas[$row->area_id]->city->name ?? null,
                'count' => (int) $row->listings_count,
            ])
            ->values()
            ->all();
    }

    private function recordView(Property $property, Request $request): void
    {
        $tenantId = $property->tenant_id;
        $key = 'tenant.'.$tenantId.'.property.'.$property->id.'.view.'.sha1((string) $request->ip());

        if (! Cache::add($key, 1, now()->addHours(6))) {
            return;
        }

        $property->increment('views_count');
    }

    private function logoUrl(Tenant $tenant): ?string
    {
        return $tenant->logo_path ? Storage::disk('public')->url($tenant->logo_path) : null;
    }

    private function normalizedFilters(array $filters): array
    {
        ksort($filters);

        return $filters;
    }
}
