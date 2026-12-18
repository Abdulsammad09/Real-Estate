<?php

namespace App\Support;

use App\Models\Tenant;

class TenantHostResolver
{
    public function normalize(string $host): string
    {
        $host = strtolower(trim($host));

        return preg_replace('/:\d+$/', '', $host) ?? $host;
    }

    public function hostFrom(?string $headerHost, string $requestHost): string
    {
        return $this->normalize($headerHost ?: $requestHost);
    }

    public function findTenant(string $host): ?Tenant
    {
        $host = $this->normalize($host);

        $byDomain = Tenant::query()->where('custom_domain', $host)->first();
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

        return Tenant::query()->where('subdomain', $subdomain)->first();
    }

    public function isAdminHost(string $host): bool
    {
        return $this->normalize($host) === $this->normalize((string) config('saas.admin_host'));
    }
}
