<?php

use App\Http\Controllers\Api\V1\AuthController;
use App\Support\TenantContext;
use Illuminate\Support\Facades\Route;

Route::prefix('v1')->group(function () {
    Route::get('/health', function () {
        return response()->json([
            'status' => 'ok',
        ]);
    });

    Route::prefix('auth')->group(function () {
        Route::post('/login', [AuthController::class, 'login']);
        Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
        Route::post('/reset-password', [AuthController::class, 'resetPassword']);

        Route::middleware('auth:sanctum')->group(function () {
            Route::post('/logout', [AuthController::class, 'logout']);
            Route::get('/me', [AuthController::class, 'me']);
        });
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

    Route::middleware(['auth:sanctum', 'role:super_admin'])->get('/admin/ping', function () {
        return response()->json(['message' => 'ok']);
    });
});
