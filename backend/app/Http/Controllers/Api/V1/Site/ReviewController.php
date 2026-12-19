<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\StorePropertyReviewRequest;
use App\Services\PropertyReviewService;
use Illuminate\Http\JsonResponse;

class ReviewController extends Controller
{
    public function __construct(private PropertyReviewService $reviews) {}

    public function store(StorePropertyReviewRequest $request, string $slug): JsonResponse
    {
        $review = $this->reviews->submit($request, $slug, $request->validated());

        return response()->json([
            'message' => 'Review submitted. It will appear after the agency approves it.',
            'data' => $review ? [
                'id' => $review->id,
                'status' => $review->status,
            ] : null,
        ], 201);
    }
}
