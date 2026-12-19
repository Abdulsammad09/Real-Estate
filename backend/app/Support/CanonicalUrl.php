<?php

namespace App\Support;

use App\Models\Tenant;

class CanonicalUrl
{
    public function host(Tenant $tenant): string
    {
        if ($tenant->custom_domain && $tenant->custom_domain_status === 'verified') {
            return strtolower($tenant->custom_domain);
        }

        $base = $this->stripPort((string) config('saas.base_domain'));

        return $tenant->subdomain.'.'.$base;
    }

    public function base(Tenant $tenant): string
    {
        $host = $this->host($tenant);
        $scheme = $this->scheme($host);

        return $scheme.'://'.$host.$this->portSuffix($host, $scheme);
    }

    public function absolute(Tenant $tenant, string $path): string
    {
        $path = '/'.ltrim($path, '/');

        if ($path === '/') {
            return $this->base($tenant).'/';
        }

        return $this->base($tenant).$path;
    }

    private function scheme(string $host): string
    {
        return $this->isLocalHost($host) ? 'http' : 'https';
    }

    private function portSuffix(string $host, string $scheme): string
    {
        if (! $this->isLocalHost($host)) {
            return '';
        }

        $port = (string) config('saas.frontend_port', '3000');

        if ($port === '' || ($scheme === 'http' && $port === '80') || ($scheme === 'https' && $port === '443')) {
            return '';
        }

        return ':'.$port;
    }

    private function isLocalHost(string $host): bool
    {
        $host = $this->stripPort($host);
        $base = $this->stripPort((string) config('saas.base_domain'));

        return $host === 'localhost'
            || $host === $base
            || str_ends_with($host, '.localhost')
            || str_ends_with($host, '.'.$base) && $base === 'localhost';
    }

    private function stripPort(string $host): string
    {
        $host = strtolower(trim($host));

        return preg_replace('/:\d+$/', '', $host) ?? $host;
    }
}
