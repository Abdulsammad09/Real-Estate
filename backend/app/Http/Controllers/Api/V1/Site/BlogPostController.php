<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Resources\PublicBlogPostResource;
use App\Services\BlogPostService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class BlogPostController extends Controller
{
    public function __construct(private BlogPostService $posts) {}

    public function index(): AnonymousResourceCollection
    {
        return PublicBlogPostResource::collection($this->posts->publicIndex());
    }

    public function show(string $slug): JsonResponse
    {
        return response()->json([
            'data' => (new PublicBlogPostResource($this->posts->publicShow($slug)))->resolve(request()),
        ]);
    }
}
