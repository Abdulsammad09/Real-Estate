<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Services\PublicSeoService;
use Illuminate\Http\JsonResponse;

class SeoController extends Controller
{
    public function __construct(private PublicSeoService $seo) {}

    public function show(): JsonResponse
    {
        return response()->json($this->seo->payload());
    }
}
