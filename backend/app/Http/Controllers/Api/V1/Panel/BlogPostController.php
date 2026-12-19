<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\StoreBlogPostRequest;
use App\Http\Requests\Panel\UpdateBlogPostRequest;
use App\Http\Resources\BlogPostResource;
use App\Models\BlogPost;
use App\Services\BlogPostService;
use Illuminate\Foundation\Auth\Access\AuthorizesRequests;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BlogPostController extends Controller
{
    use AuthorizesRequests;

    public function __construct(private BlogPostService $posts) {}

    public function index(): AnonymousResourceCollection
    {
        $this->authorize('viewAny', BlogPost::class);

        return BlogPostResource::collection($this->posts->listForPanel());
    }

    public function store(StoreBlogPostRequest $request): JsonResponse
    {
        $this->authorize('create', BlogPost::class);

        $post = $this->posts->create($request->validated());

        return (new BlogPostResource($post))->response()->setStatusCode(201);
    }

    public function show(BlogPost $blogPost): BlogPostResource
    {
        $this->authorize('view', $blogPost);

        return new BlogPostResource($blogPost);
    }

    public function update(UpdateBlogPostRequest $request, BlogPost $blogPost): BlogPostResource
    {
        $this->authorize('update', $blogPost);

        return new BlogPostResource($this->posts->update($blogPost, $request->validated()));
    }

    public function destroy(BlogPost $blogPost): JsonResponse
    {
        $this->authorize('delete', $blogPost);
        $this->posts->delete($blogPost);

        return response()->json(['message' => 'Post deleted.']);
    }
}
