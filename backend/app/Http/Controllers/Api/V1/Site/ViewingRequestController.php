<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\StoreSiteViewingRequest;
use App\Http\Resources\ViewingRequestResource;
use App\Services\ViewingRequestService;
use Illuminate\Http\JsonResponse;

class ViewingRequestController extends Controller
{
    public function __construct(private ViewingRequestService $viewings) {}

    public function store(StoreSiteViewingRequest $request): JsonResponse
    {
        $viewing = $this->viewings->submit($request, $request->validated());

        return response()->json([
            'message' => 'Viewing request sent. The agency will confirm the visit time.',
            'data' => $viewing ? new ViewingRequestResource($viewing) : null,
        ], 201);
    }
}
