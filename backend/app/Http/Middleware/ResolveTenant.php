<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenant
{
    public function __construct(private TenantContext $tenantContext) {}

    public function handle(Request $request, Closure $next): Response
    {
        $host = $this->normalizeHost($request->header('X-Tenant-Host') ?: $request->getHost());
        $tenant = $this->findTenant($host);

        if ($tenant === null) {
            return response()->json(['message' => 'Website not found'], 404);
        }

        if ($tenant->isUnavailable()) {
            return response()->json(['message' => 'This website is currently unavailable'], 503);
        }

        if (! $tenant->isPubliclyResolvable()) {
            return response()->json(['message' => 'Website not found'], 404);
        }

        $this->tenantContext->set($tenant);

        return $next($request);
    }

    private function findTenant(string $host): ?Tenant
    {
        $byDomain = Tenant::query()
            ->where('custom_domain', $host)
            ->first();

        if ($byDomain) {
            return $byDomain;
        }

        $baseDomain = $this->normalizeHost((string) config('saas.base_domain'));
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

    private function normalizeHost(string $host): string
    {
        $host = strtolower(trim($host));
        $host = preg_replace('/:\d+$/', '', $host) ?? $host;

        return $host;
    }
}
