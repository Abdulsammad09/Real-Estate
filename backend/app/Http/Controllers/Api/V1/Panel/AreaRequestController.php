<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Models\AreaRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AreaRequestController extends Controller
{
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'city_id' => ['required', 'exists:cities,id'],
            'name' => ['required', 'string', 'max:120'],
        ]);

        $record = AreaRequest::query()->create([
            ...$data,
            'status' => 'pending',
        ]);

        return response()->json(['data' => $record], 201);
    }
}
