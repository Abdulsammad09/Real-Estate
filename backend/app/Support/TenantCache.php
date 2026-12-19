<?php

namespace App\Support;

use Illuminate\Support\Facades\Cache;

class TenantCache
{
    public static function version(?int $tenantId = null): int
    {
        $tenantId ??= app(TenantContext::class)->id();

        if ($tenantId === null) {
            return 1;
        }

        return (int) Cache::get(self::key($tenantId), 1);
    }

    public static function bump(?int $tenantId = null): void
    {
        $tenantId ??= app(TenantContext::class)->id();

        if ($tenantId === null) {
            return;
        }

        Cache::forever(self::key($tenantId), self::version($tenantId) + 1);
    }

    public static function remember(string $suffix, int $seconds, callable $callback, ?int $tenantId = null): mixed
    {
        $tenantId ??= app(TenantContext::class)->id();

        if ($tenantId === null) {
            return $callback();
        }

        $key = 'tenant.'.$tenantId.'.v'.self::version($tenantId).'.'.$suffix;

        return Cache::remember($key, $seconds, $callback);
    }

    private static function key(int $tenantId): string
    {
        return "tenant.{$tenantId}.cache_version";
    }
}
