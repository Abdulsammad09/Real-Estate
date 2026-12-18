<?php

namespace App\Http\Middleware;

use App\Support\TenantContext;
use App\Support\TenantHostResolver;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ResolveTenant
{
    public function __construct(
        private TenantContext $tenantContext,
        private TenantHostResolver $hosts,
    ) {}

    public function handle(Request $request, Closure $next, string $mode = 'public'): Response
    {
        $host = $this->hosts->hostFrom($request->header('X-Tenant-Host'), $request->getHost());
        $tenant = $this->hosts->findTenant($host);

        if ($tenant === null) {
            return response()->json(['message' => 'Website not found'], 404);
        }

        if ($mode !== 'panel' && $tenant->isUnavailable()) {
            return response()->json(['message' => 'This website is currently unavailable'], 503);
        }

        if ($mode !== 'panel' && ! $tenant->isPubliclyResolvable()) {
            return response()->json(['message' => 'Website not found'], 404);
        }

        $this->tenantContext->set($tenant);

        return $next($request);
    }
}
