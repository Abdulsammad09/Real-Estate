<?php

namespace App\Providers;

use App\Models\Tenant;
use App\Models\User;
use App\Observers\TenantObserver;
use Illuminate\Support\Facades\Gate;
use App\Support\GdImageProcessor;
use App\Support\TenantContext;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->singleton(TenantContext::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        app(GdImageProcessor::class)->assertReady();
        Tenant::observe(TenantObserver::class);

        Gate::before(function (User $user): ?bool {
            return $user->isSuperAdmin() && $user->isActive() ? true : null;
        });

        RateLimiter::for('site', function (Request $request) {
            $max = app()->environment('testing') ? 1000 : 60;

            return Limit::perMinute($max)->by($request->ip());
        });
    }
}
