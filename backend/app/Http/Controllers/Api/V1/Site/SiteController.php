<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Services\PublicSiteService;
use Illuminate\Http\JsonResponse;

class SiteController extends Controller
{
    public function __construct(private PublicSiteService $site) {}

    public function settings(): JsonResponse
    {
        return response()->json($this->site->settings());
    }

    public function home(): JsonResponse
    {
        return response()->json($this->site->home());
    }
}
