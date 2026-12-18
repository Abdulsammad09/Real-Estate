<?php

use App\Http\Middleware\EnsureRole;
use App\Http\Middleware\EnsureTenantCanWrite;
use App\Http\Middleware\EnsureTenantMember;
use App\Http\Middleware\ResetTenantContext;
use App\Http\Middleware\ResolveTenant;
use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Routing\Middleware\SubstituteBindings;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__.'/../routes/web.php',
        api: __DIR__.'/../routes/api.php',
        commands: __DIR__.'/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware): void {
        $middleware->alias([
            'tenant' => ResolveTenant::class,
            'role' => EnsureRole::class,
            'tenant.writable' => EnsureTenantCanWrite::class,
            'tenant.member' => EnsureTenantMember::class,
        ]);
        $middleware->api(prepend: [
            ResetTenantContext::class,
        ]);
        $middleware->prependToPriorityList(SubstituteBindings::class, ResolveTenant::class);
    })
    ->withExceptions(function (Exceptions $exceptions): void {
        $exceptions->shouldRenderJsonWhen(fn () => true);
    })->create();
