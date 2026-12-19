<?php

namespace App\Services;

use App\Models\AuditLog;
use App\Models\User;

class AuditLogger
{
    public function record(?User $user, int $tenantId, string $action, string $subjectType, ?int $subjectId, string $summary): void
    {
        $log = new AuditLog([
            'user_id' => $user?->id,
            'action' => $action,
            'subject_type' => $subjectType,
            'subject_id' => $subjectId,
            'summary' => $summary,
        ]);
        $log->tenant_id = $tenantId;
        $log->save();
    }
}
