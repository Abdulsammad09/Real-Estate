<?php

namespace App\Http\Middleware;

use App\Models\Tenant;
use App\Models\User;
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
        $tenant = $mode === 'panel'
            ? $this->tenantForPanel($request)
            : $this->tenantForPublicRequest($request);

        if ($tenant instanceof Response) {
            return $tenant;
        }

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

    private function tenantForPanel(Request $request): Tenant|Response|null
    {
        $user = $request->user();

        if ($user instanceof User && $user->isSuperAdmin()) {
            return $this->tenantForPublicRequest($request);
        }

        if (! $user instanceof User || $user->tenant_id === null) {
            return $this->tenantForPublicRequest($request);
        }

        $tenant = Tenant::query()->find($user->tenant_id);
        if ($tenant === null) {
            return response()->json(['message' => 'You are not allowed to do that.'], 403);
        }

        $claimed = $this->tenantForPublicRequest($request);
        if ($claimed instanceof Tenant && (int) $claimed->id !== (int) $tenant->id) {
            return response()->json(['message' => 'You are not allowed to do that.'], 403);
        }

        return $tenant;
    }

    private function tenantForPublicRequest(Request $request): ?Tenant
    {
        $headerHost = $request->header('X-Tenant-Host');
        if (is_string($headerHost) && trim($headerHost) !== '') {
            return $this->hosts->findTenant($this->hosts->normalize($headerHost));
        }

        foreach ($this->publicHostCandidates($request) as $host) {
            $tenant = $this->hosts->findTenant($host);
            if ($tenant !== null) {
                return $tenant;
            }
        }

        return null;
    }

    /**
     * @return list<string>
     */
    private function publicHostCandidates(Request $request): array
    {
        $hosts = [$this->hosts->normalize($request->getHost())];

        foreach (['Origin', 'Referer'] as $header) {
            $host = $this->hostFromUrl($request->header($header));
            if ($host !== null) {
                $hosts[] = $host;
            }
        }

        return array_values(array_unique(array_filter($hosts)));
    }

    private function hostFromUrl(mixed $value): ?string
    {
        if (! is_string($value) || trim($value) === '') {
            return null;
        }

        $host = parse_url($value, PHP_URL_HOST);

        return is_string($host) && $host !== '' ? $this->hosts->normalize($host) : null;
    }
}
