<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Models\AuditLog;
use Illuminate\Http\JsonResponse;

class AuditLogController extends Controller
{
    public function __invoke(): JsonResponse
    {
        $logs = AuditLog::query()
            ->with('user:id,name')
            ->latest('id')
            ->paginate(30);

        return response()->json($logs);
    }
}
