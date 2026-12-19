<?php

namespace App\Http\Middleware;

use App\Support\TenantContext;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantMember
{
    public function __construct(private TenantContext $tenantContext) {}

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        $tenantId = $this->tenantContext->id();

        if (! $user || ! $user->isActive() || $tenantId === null) {
            return response()->json(['message' => 'You are not allowed to do that.'], 403);
        }

        if (! $user->isSuperAdmin() && (int) $user->tenant_id !== (int) $tenantId) {
            return response()->json(['message' => 'You are not allowed to do that.'], 403);
        }

        return $next($request);
    }
}
