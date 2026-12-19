<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\SearchSitePropertiesRequest;
use App\Http\Resources\PublicPropertyResource;
use App\Services\PublicSiteService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class PropertyController extends Controller
{
    public function __construct(private PublicSiteService $site) {}

    public function index(SearchSitePropertiesRequest $request): JsonResponse
    {
        return response()->json($this->site->search($request->validated()));
    }

    public function show(Request $request, string $slug): PublicPropertyResource
    {
        return new PublicPropertyResource($this->site->detail($slug, $request));
    }

    public function similar(string $slug): JsonResponse
    {
        return response()->json([
            'data' => $this->site->similar($slug),
        ]);
    }
}
