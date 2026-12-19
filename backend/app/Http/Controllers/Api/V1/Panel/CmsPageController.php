<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\StoreCmsPageRequest;
use App\Http\Requests\Panel\UpdateCmsPageRequest;
use App\Http\Resources\CmsPageResource;
use App\Models\CmsPage;
use App\Services\CmsPageService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class CmsPageController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private CmsPageService $pages) {}

    public function index(): AnonymousResourceCollection
    {
        $this->authorize('viewAny', CmsPage::class);

        return CmsPageResource::collection($this->pages->listForPanel());
    }

    public function store(StoreCmsPageRequest $request): JsonResponse
    {
        $this->authorize('create', CmsPage::class);

        $page = $this->pages->create($request->validated());

        return (new CmsPageResource($page))->response()->setStatusCode(201);
    }

    public function show(CmsPage $cmsPage): CmsPageResource
    {
        $this->authorize('view', $cmsPage);

        return new CmsPageResource($cmsPage);
    }

    public function update(UpdateCmsPageRequest $request, CmsPage $cmsPage): CmsPageResource
    {
        $this->authorize('update', $cmsPage);

        return new CmsPageResource($this->pages->update($cmsPage, $request->validated()));
    }

    public function destroy(CmsPage $cmsPage): JsonResponse
    {
        $this->authorize('delete', $cmsPage);

        $this->pages->delete($cmsPage);

        return response()->json(['message' => 'Page deleted.']);
    }
}
