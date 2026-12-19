<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicCmsPageResource;
use App\Services\CmsPageService;
use Illuminate\Http\JsonResponse;

class CmsPageController extends Controller
{
    public function __construct(private CmsPageService $pages) {}

    public function index(): JsonResponse
    {
        return response()->json([
            'data' => $this->pages->menuPages(),
        ]);
    }

    public function show(string $slug): JsonResponse
    {
        return response()->json([
            'data' => (new PublicCmsPageResource($this->pages->publicPage($slug)))->resolve(),
        ]);
    }
}
