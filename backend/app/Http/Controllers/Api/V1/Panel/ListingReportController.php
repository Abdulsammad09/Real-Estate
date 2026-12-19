<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Services\ListingReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ListingReportController extends Controller
{
    public function __construct(private ListingReportService $reports) {}

    public function __invoke(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->reports->forUser($request->user()),
        ]);
    }
}
