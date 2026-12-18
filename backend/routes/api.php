<?php

use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\MasterDataController;
use App\Http\Controllers\Api\V1\Admin\PlanController;
use App\Http\Controllers\Api\V1\Admin\PropertyController as AdminPropertyController;
use App\Http\Controllers\Api\V1\Admin\SubscriptionController;
use App\Http\Controllers\Api\V1\Admin\TenantController;
use App\Http\Controllers\Api\V1\AuthController;
use App\Http\Controllers\Api\V1\MetaController;
use App\Http\Controllers\Api\V1\Panel\AreaRequestController;
use App\Http\Controllers\Api\V1\Panel\LeadController as PanelLeadController;
use App\Http\Controllers\Api\V1\Panel\PlanUsageController;
use App\Http\Controllers\Api\V1\Panel\PropertyController;
use App\Http\Controllers\Api\V1\Panel\PropertyImageController;
use App\Http\Controllers\Api\V1\Panel\SettingsController;
use App\Http\Controllers\Api\V1\Panel\TeamController;
use App\Http\Controllers\Api\V1\Site\LeadController as SiteLeadController;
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
        Route::middleware('tenant')->post('/accept-invite', [AuthController::class, 'acceptInvite']);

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

    Route::get('/meta/property-types', [MetaController::class, 'propertyTypes']);
    Route::get('/meta/amenities', [MetaController::class, 'amenities']);
    Route::get('/meta/cities', [MetaController::class, 'cities']);
    Route::get('/meta/cities/{city}/areas', [MetaController::class, 'areas']);

    Route::middleware('tenant')->group(function () {
        Route::post('/site/leads', [SiteLeadController::class, 'store']);
        Route::post('/site/track-click', [SiteLeadController::class, 'trackClick']);
    });

    Route::middleware(['auth:sanctum', 'tenant:panel', 'tenant.member', 'role:agency_owner,agent', 'tenant.writable'])->group(function () {
        Route::get('/panel/plan-usage', PlanUsageController::class);
        Route::post('/panel/area-requests', [AreaRequestController::class, 'store']);
        Route::get('/panel/agents', [PropertyController::class, 'agents']);
        Route::get('/panel/properties', [PropertyController::class, 'index']);
        Route::post('/panel/properties', [PropertyController::class, 'store']);
        Route::get('/panel/properties/{property}', [PropertyController::class, 'show']);
        Route::put('/panel/properties/{property}', [PropertyController::class, 'update']);
        Route::delete('/panel/properties/{property}', [PropertyController::class, 'destroy']);
        Route::patch('/panel/properties/{property}/status', [PropertyController::class, 'updateStatus']);
        Route::patch('/panel/properties/{property}/featured', [PropertyController::class, 'toggleFeatured']);
        Route::post('/panel/properties/{property}/duplicate', [PropertyController::class, 'duplicate']);
        Route::get('/panel/properties/{property}/images', [PropertyImageController::class, 'index']);
        Route::post('/panel/properties/{property}/images', [PropertyImageController::class, 'store']);
        Route::put('/panel/properties/{property}/images/reorder', [PropertyImageController::class, 'reorder']);
        Route::patch('/panel/properties/{property}/images/{image}/cover', [PropertyImageController::class, 'cover']);
        Route::delete('/panel/properties/{property}/images/{image}', [PropertyImageController::class, 'destroy']);
        Route::get('/panel/leads', [PanelLeadController::class, 'index']);
        Route::get('/panel/leads/track-counts', [PanelLeadController::class, 'trackCounts']);
        Route::get('/panel/leads/export', [PanelLeadController::class, 'export']);
        Route::get('/panel/leads/{lead}', [PanelLeadController::class, 'show']);
        Route::patch('/panel/leads/{lead}/status', [PanelLeadController::class, 'updateStatus']);
        Route::patch('/panel/leads/{lead}/assign', [PanelLeadController::class, 'assign']);
        Route::post('/panel/leads/{lead}/notes', [PanelLeadController::class, 'storeNote']);
    });

    Route::middleware(['auth:sanctum', 'tenant:panel', 'tenant.member', 'role:agency_owner', 'tenant.writable'])->group(function () {
        Route::get('/panel/settings', [SettingsController::class, 'show']);
        Route::post('/panel/settings', [SettingsController::class, 'update']);
        Route::put('/panel/settings/subdomain', [SettingsController::class, 'updateSubdomain']);
        Route::post('/panel/settings/custom-domain', [SettingsController::class, 'requestDomain']);
        Route::post('/panel/settings/custom-domain/verify', [SettingsController::class, 'verifyDomain']);
        Route::post('/panel/settings/onboarding/complete', [SettingsController::class, 'completeOnboarding']);
        Route::get('/panel/team', [TeamController::class, 'index']);
        Route::post('/panel/team', [TeamController::class, 'store']);
        Route::post('/panel/team/{agent}/resend', [TeamController::class, 'resend']);
        Route::patch('/panel/team/{agent}/status', [TeamController::class, 'updateStatus']);
    });

    Route::middleware(['auth:sanctum', 'role:super_admin'])->prefix('admin')->group(function () {
        Route::get('/dashboard', DashboardController::class);
        Route::get('/tenants', [TenantController::class, 'index']);
        Route::post('/tenants', [TenantController::class, 'store']);
        Route::get('/tenants/{tenant}', [TenantController::class, 'show']);
        Route::put('/tenants/{tenant}', [TenantController::class, 'update']);
        Route::patch('/tenants/{tenant}/status', [TenantController::class, 'updateStatus']);
        Route::delete('/tenants/{tenant}', [TenantController::class, 'destroy']);

        Route::get('/plans', [PlanController::class, 'index']);
        Route::post('/plans', [PlanController::class, 'store']);
        Route::get('/plans/{plan}', [PlanController::class, 'show']);
        Route::put('/plans/{plan}', [PlanController::class, 'update']);
        Route::delete('/plans/{plan}', [PlanController::class, 'destroy']);

        Route::get('/subscriptions', [SubscriptionController::class, 'index']);
        Route::post('/subscriptions/activate', [SubscriptionController::class, 'activate']);
        Route::post('/subscriptions/{subscription}/extend', [SubscriptionController::class, 'extend']);

        Route::get('/property-types', [MasterDataController::class, 'propertyTypes']);
        Route::post('/property-types', [MasterDataController::class, 'storePropertyType']);
        Route::put('/property-types/{propertyType}', [MasterDataController::class, 'updatePropertyType']);
        Route::get('/amenities', [MasterDataController::class, 'amenities']);
        Route::post('/amenities', [MasterDataController::class, 'storeAmenity']);
        Route::put('/amenities/{amenity}', [MasterDataController::class, 'updateAmenity']);
        Route::get('/cities', [MasterDataController::class, 'cities']);
        Route::post('/cities', [MasterDataController::class, 'storeCity']);
        Route::put('/cities/{city}', [MasterDataController::class, 'updateCity']);
        Route::get('/areas', [MasterDataController::class, 'areas']);
        Route::post('/areas', [MasterDataController::class, 'storeArea']);
        Route::put('/areas/{area}', [MasterDataController::class, 'updateArea']);
        Route::get('/area-requests', [MasterDataController::class, 'areaRequests']);
        Route::patch('/area-requests/{areaRequest}', [MasterDataController::class, 'reviewAreaRequest']);
        Route::get('/properties', [AdminPropertyController::class, 'index']);
        Route::get('/properties/{property}', [AdminPropertyController::class, 'show']);
    });
});
