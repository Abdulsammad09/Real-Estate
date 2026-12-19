<?php

namespace App\Support;

use App\Models\Tenant;

class TenantHostResolver
{
    public const KIND_API = 'api';

    public const KIND_ADMIN = 'admin';

    public const KIND_MARKETING = 'marketing';

    public const KIND_WWW = 'www';

    public const KIND_TENANT = 'tenant';

    public const KIND_UNKNOWN = 'unknown';

    public function normalize(string $host): string
    {
        $host = strtolower(trim($host));

        return preg_replace('/:\d+$/', '', $host) ?? $host;
    }

    public function hostFrom(?string $headerHost, string $requestHost): string
    {
        return $this->normalize($headerHost ?: $requestHost);
    }

    /**
     * @return array{kind: string, host: string, tenant: ?Tenant}
     */
    public function classify(string $host): array
    {
        $host = $this->normalize($host);

        if ($this->isApiHost($host)) {
            return ['kind' => self::KIND_API, 'host' => $host, 'tenant' => null];
        }

        if ($this->isAdminHost($host)) {
            return ['kind' => self::KIND_ADMIN, 'host' => $host, 'tenant' => null];
        }

        if ($this->isMarketingHost($host)) {
            return ['kind' => self::KIND_MARKETING, 'host' => $host, 'tenant' => null];
        }

        if ($this->isWwwHost($host)) {
            return ['kind' => self::KIND_WWW, 'host' => $host, 'tenant' => null];
        }

        $tenant = $this->findTenant($host);

        return [
            'kind' => $tenant ? self::KIND_TENANT : self::KIND_UNKNOWN,
            'host' => $host,
            'tenant' => $tenant,
        ];
    }

    public function findTenant(string $host): ?Tenant
    {
        $host = $this->normalize($host);

        if ($this->isPlatformHost($host)) {
            return null;
        }

        $byDomain = Tenant::query()
            ->where('custom_domain', $host)
            ->whereIn('custom_domain_status', ['verified', 'live'])
            ->first();
        if ($byDomain) {
            return $byDomain;
        }

        $baseDomain = $this->normalize((string) config('saas.base_domain'));
        $suffix = '.'.$baseDomain;

        if ($host === $baseDomain || ! str_ends_with($host, $suffix)) {
            return null;
        }

        $subdomain = substr($host, 0, -strlen($suffix));
        if ($subdomain === '' || str_contains($subdomain, '.')) {
            return null;
        }

        if (in_array($subdomain, config('saas.reserved_subdomains', []), true)) {
            return null;
        }

        return Tenant::query()->where('subdomain', $subdomain)->first();
    }

    public function isAdminHost(string $host): bool
    {
        return $this->normalize($host) === $this->normalize((string) config('saas.admin_host'));
    }

    public function isApiHost(string $host): bool
    {
        $host = $this->normalize($host);
        $apiHost = $this->normalize((string) config('saas.api_host'));

        return $host === $apiHost || $host === '127.0.0.1' || $host === '::1';
    }

    public function isMarketingHost(string $host): bool
    {
        return $this->normalize($host) === $this->normalize((string) config('saas.marketing_host'));
    }

    public function isMainHost(string $host): bool
    {
        $host = $this->normalize($host);
        $base = $this->normalize((string) config('saas.base_domain'));

        return $this->isMarketingHost($host)
            || $host === $base
            || $host === 'localhost'
            || $host === '127.0.0.1'
            || $host === '::1';
    }

    public function isWwwHost(string $host): bool
    {
        $host = $this->normalize($host);
        $marketing = $this->normalize((string) config('saas.marketing_host'));
        $base = $this->normalize((string) config('saas.base_domain'));

        return $host === 'www.'.$marketing || $host === 'www.'.$base;
    }

    public function isPlatformHost(string $host): bool
    {
        return $this->isApiHost($host)
            || $this->isAdminHost($host)
            || $this->isMarketingHost($host)
            || $this->isWwwHost($host);
    }
}
