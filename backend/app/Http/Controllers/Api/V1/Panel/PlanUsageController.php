<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Services\PlanLimitService;
use Illuminate\Http\JsonResponse;

class PlanUsageController extends Controller
{
    public function __invoke(PlanLimitService $limits): JsonResponse
    {
        return response()->json($limits->usage());
    }
}
