<?php

namespace App\Services;

use App\Models\Tenant;
use Illuminate\Support\Facades\Http;
use Illuminate\Validation\ValidationException;

class CustomDomainLaunchService
{
    public function launch(Tenant $tenant): Tenant
    {
        if (! in_array($tenant->custom_domain_status, ['verified', 'live'], true) || ! $tenant->custom_domain) {
            throw ValidationException::withMessages([
                'custom_domain' => ['Verify DNS before launching the custom domain.'],
            ]);
        }

        try {
            $response = Http::timeout(8)->withOptions(['allow_redirects' => true])->get('https://'.$tenant->custom_domain);
        } catch (\Throwable) {
            throw ValidationException::withMessages([
                'custom_domain' => ['HTTPS is not ready on this custom domain yet.'],
            ]);
        }

        if (! $response->successful()) {
            throw ValidationException::withMessages([
                'custom_domain' => ['HTTPS is not ready on this custom domain yet.'],
            ]);
        }

        $tenant->update(['custom_domain_status' => 'live']);

        return $tenant->fresh();
    }
}
