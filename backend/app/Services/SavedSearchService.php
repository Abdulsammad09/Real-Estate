<?php

namespace App\Services;

use App\Mail\SavedSearchConfirmMail;
use App\Mail\SavedSearchMatchMail;
use App\Models\Property;
use App\Models\SavedSearch;
use App\Models\Tenant;
use App\Support\TenantContext;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class SavedSearchService
{
    public function __construct(
        private TenantContext $tenantContext,
        private PublicSiteService $site,
    ) {}

    public function store(array $data, string $ip): ?SavedSearch
    {
        if (! empty($data['website'])) {
            return null;
        }

        $tenant = $this->activeTenant();
        $this->assertRateLimit($ip);

        $email = strtolower($data['email']);
        $filters = $this->normalizedFilters($data['filters'] ?? []);

        $existing = SavedSearch::query()
            ->where('email', $email)
            ->where('is_active', true)
            ->get()
            ->first(fn (SavedSearch $search) => $search->filters === $filters);

        if ($existing) {
            Mail::to($existing->email)->send(new SavedSearchConfirmMail($tenant, $existing));

            return $existing;
        }

        $search = new SavedSearch([
            'email' => $email,
            'filters' => $filters,
            'unsubscribe_token' => Str::random(40),
            'is_active' => true,
        ]);
        $search->tenant_id = $tenant->id;
        $search->save();

        Mail::to($search->email)->send(new SavedSearchConfirmMail($tenant, $search));
        RateLimiter::hit($this->rateKey($ip), 3600);

        return $search;
    }

    public function unsubscribe(string $token): void
    {
        $search = SavedSearch::query()->where('unsubscribe_token', $token)->first();
        if (! $search) {
            throw ValidationException::withMessages([
                'token' => ['This saved search was not found.'],
            ]);
        }

        $search->forceFill(['is_active' => false])->save();
    }

    public function notifyFor(Property $property): void
    {
        if ($property->status !== Property::STATUS_PUBLISHED) {
            return;
        }

        $tenant = $this->tenantContext->get();
        if (! $tenant) {
            return;
        }

        SavedSearch::query()
            ->where('is_active', true)
            ->get()
            ->each(function (SavedSearch $search) use ($property, $tenant) {
                if (! $this->site->matchesPublishedSearch($property, $search->filters ?? [])) {
                    return;
                }

                Mail::to($search->email)->send(new SavedSearchMatchMail($tenant, $property, $search));
                $search->forceFill(['last_notified_at' => now()])->save();
            });
    }

    private function normalizedFilters(array $filters): array
    {
        $clean = [];
        foreach ([
            'purpose', 'type', 'property_type', 'property_type_id', 'category', 'corner',
            'city', 'city_id', 'area', 'area_id', 'min_price', 'max_price', 'min_area',
            'max_area', 'area_unit', 'bedrooms', 'bathrooms', 'furnished', 'featured',
            'keyword', 'q',
        ] as $key) {
            if (! array_key_exists($key, $filters) || $filters[$key] === null || $filters[$key] === '') {
                continue;
            }
            $clean[$key] = is_numeric($filters[$key]) && ! in_array($key, ['purpose', 'type', 'property_type', 'category', 'city', 'area', 'area_unit', 'furnished', 'keyword', 'q'], true)
                ? $filters[$key] + 0
                : $filters[$key];
        }

        ksort($clean);

        return $clean;
    }

    private function activeTenant(): Tenant
    {
        $tenant = $this->tenantContext->get();
        if (! $tenant || $tenant->status !== Tenant::STATUS_ACTIVE) {
            throw ValidationException::withMessages([
                'tenant' => ['This website is not accepting saved searches yet.'],
            ]);
        }

        return $tenant;
    }

    private function assertRateLimit(string $ip): void
    {
        if (! RateLimiter::tooManyAttempts($this->rateKey($ip), 5)) {
            return;
        }

        throw ValidationException::withMessages([
            'email' => ['Too many saved searches. Please try again later.'],
        ])->status(429);
    }

    private function rateKey(string $ip): string
    {
        return 'site-saved-searches:'.$ip;
    }
}
