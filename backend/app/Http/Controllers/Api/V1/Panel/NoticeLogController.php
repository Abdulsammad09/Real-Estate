<?php

namespace App\Http\Controllers\Api\V1\Panel;

use App\Http\Controllers\Controller;
use App\Models\NoticeLog;
use Illuminate\Http\JsonResponse;

class NoticeLogController extends Controller
{
    public function __invoke(): JsonResponse
    {
        return response()->json(
            NoticeLog::query()->latest('id')->paginate(30)
        );
    }
}
