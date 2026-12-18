<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantCanWrite
{
    public function __construct(private TenantContext $tenantContext) {}

    public function handle(Request $request, Closure $next): Response
    {
        if (in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)) {
            return $next($request);
        }

        $tenant = $this->tenantContext->get() ?? $request->user()?->tenant;

        if ($tenant && in_array($tenant->status, [
            Tenant::STATUS_SUSPENDED,
            Tenant::STATUS_EXPIRED,
            Tenant::STATUS_CANCELLED,
        ], true)) {
            return response()->json([
                'message' => 'Your subscription is not active.',
            ], 403);
        }

        return $next($request);
    }
}
