<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Payment;
use App\Models\Subscription;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;

class DashboardController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json([
            'tenants' => Tenant::query()->count(),
            'pending_tenants' => Tenant::query()->where('status', Tenant::STATUS_PENDING)->count(),
            'active_tenants' => Tenant::query()->where('status', Tenant::STATUS_ACTIVE)->count(),
            'active_subscriptions' => Subscription::query()->where('status', Subscription::STATUS_ACTIVE)->count(),
            'payments_this_month' => Payment::query()
                ->where('status', Payment::STATUS_RECORDED)
                ->where('paid_at', '>=', now('Asia/Karachi')->startOfMonth()->utc())
                ->sum('amount'),
        ]);
    }
}
