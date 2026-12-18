<?php

namespace App\Http\Controllers\Api\V1\Site;

use App\Http\Controllers\Controller;
use App\Http\Requests\Site\StoreSiteLeadRequest;
use App\Http\Requests\Site\TrackClickRequest;
use App\Http\Resources\LeadResource;
use App\Services\LeadService;
use Illuminate\Http\JsonResponse;

class LeadController extends Controller
{
    public function __construct(private LeadService $leads) {}

    public function store(StoreSiteLeadRequest $request): JsonResponse
    {
        $lead = $this->leads->submitInquiry($request, $request->validated());

        return response()->json([
            'message' => 'Thank you! We will contact you soon.',
            'data' => $lead ? new LeadResource($lead) : null,
        ], 201);
    }

    public function trackClick(TrackClickRequest $request): JsonResponse
    {
        $this->leads->trackClick($request, $request->validated());

        return response()->json([
            'message' => 'Click recorded.',
        ], 201);
    }
}
