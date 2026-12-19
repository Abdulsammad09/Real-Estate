<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\UpdateViewingRequestStatusRequest;
use App\Http\Resources\ViewingRequestResource;
use App\Models\ViewingRequest;
use App\Services\ViewingRequestService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ViewingRequestController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private ViewingRequestService $viewings) {}

    public function index(Request $request): AnonymousResourceCollection
    {
        $this->authorize('viewAny', ViewingRequest::class);

        return ViewingRequestResource::collection(
            $this->viewings->queryFor($request->user(), $request)->paginate($request->integer('per_page', 15))
        );
    }

    public function show(ViewingRequest $viewingRequest): ViewingRequestResource
    {
        $this->authorize('view', $viewingRequest);

        return new ViewingRequestResource($viewingRequest->load($this->viewings->relations()));
    }

    public function updateStatus(UpdateViewingRequestStatusRequest $request, ViewingRequest $viewingRequest): ViewingRequestResource
    {
        $this->authorize('update', $viewingRequest);

        return new ViewingRequestResource(
            $this->viewings->updateStatus($viewingRequest, $request->validated())
        );
    }
}
