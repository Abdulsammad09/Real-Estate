<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Models\Property;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CommissionController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $rows = Property::query()
            ->with('agent:id,name')
            ->whereIn('status', [Property::STATUS_SOLD, Property::STATUS_RENTED])
            ->when($request->user()->isAgent(), fn ($query) => $query->where('agent_id', $request->user()->id))
            ->latest('updated_at')
            ->get(['id', 'title', 'reference_code', 'status', 'price', 'commission_amount', 'commission_note', 'agent_id']);

        return response()->json([
            'data' => $rows,
            'total_commission' => (int) $rows->sum('commission_amount'),
        ]);
    }
}
