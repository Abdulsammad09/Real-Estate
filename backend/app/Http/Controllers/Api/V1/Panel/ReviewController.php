<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Http\Requests\Panel\UpdateReviewStatusRequest;
use App\Models\PropertyReview;
use App\Support\TenantCache;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReviewController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $reviews = PropertyReview::query()
            ->with('property:id,title,reference_code,agent_id')
            ->when($request->user()->isAgent(), function ($query) use ($request) {
                $query->whereHas('property', fn ($property) => $property->where('agent_id', $request->user()->id));
            })
            ->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))
            ->latest('id')
            ->paginate(20);

        return response()->json($reviews);
    }

    public function updateStatus(UpdateReviewStatusRequest $request, PropertyReview $review): JsonResponse
    {
        $review->load('property');
        abort_if($request->user()->isAgent() && (int) $review->property?->agent_id !== (int) $request->user()->id, 403, 'You can only review listings assigned to you.');

        $review->status = $request->validated('status');
        $review->save();
        TenantCache::bump($review->tenant_id);

        return response()->json([
            'message' => 'Review updated.',
            'data' => [
                'id' => $review->id,
                'status' => $review->status,
            ],
        ]);
    }
}
