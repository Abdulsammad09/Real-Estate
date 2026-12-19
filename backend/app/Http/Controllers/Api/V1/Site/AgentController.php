<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Services\PublicSiteService;
use Illuminate\Http\JsonResponse;

class AgentController extends Controller
{
    public function __construct(private PublicSiteService $site) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->site->agents(),
        ]);
    }

    public function show(int $agent): JsonResponse
    {
        return response()->json([
            'data' => $this->site->agent($agent),
        ]);
    }
}
