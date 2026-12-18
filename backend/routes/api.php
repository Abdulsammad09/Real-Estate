<?php

use App\Support\TenantContext;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        return response()->json([
            'status' => 'ok',
        ]);
    });

    Route::middleware('tenant')->get('/tenant/current', function (TenantContext $tenantContext) {
        $tenant = $tenantContext->get();

        return response()->json([
            'id' => $tenant->id,
            'name' => $tenant->name,
            'subdomain' => $tenant->subdomain,
            'status' => $tenant->status,
        ]);
    });
});
