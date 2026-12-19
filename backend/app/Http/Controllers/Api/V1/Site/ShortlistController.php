<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\ShortlistRequest;
use App\Services\PublicSiteService;
use Illuminate\Http\JsonResponse;

class ShortlistController extends Controller
{
    public function __construct(private PublicSiteService $site) {}

    public function __invoke(ShortlistRequest $request): JsonResponse
    {
        $ids = array_filter(explode(',', (string) $request->validated('ids', '')));

        return response()->json([
            'data' => $this->site->shortlist(array_slice($ids, 0, 48)),
        ]);
    }
}
