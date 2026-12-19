<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\StoreSavedSearchRequest;
use App\Http\Requests\Site\UnsubscribeSavedSearchRequest;
use App\Services\SavedSearchService;
use Illuminate\Http\JsonResponse;

class SavedSearchController extends Controller
{
    public function __construct(private SavedSearchService $savedSearches) {}

    public function store(StoreSavedSearchRequest $request): JsonResponse
    {
        $search = $this->savedSearches->store($request->validated(), (string) $request->ip());

        return response()->json([
            'message' => 'Saved search alerts are on. We will email you when a matching listing is published.',
            'data' => $search ? [
                'id' => $search->id,
                'email' => $search->email,
            ] : null,
        ], 201);
    }

    public function unsubscribe(UnsubscribeSavedSearchRequest $request): JsonResponse
    {
        $this->savedSearches->unsubscribe($request->validated('token'));

        return response()->json([
            'message' => 'You will no longer receive alerts for this saved search.',
        ]);
    }
}
