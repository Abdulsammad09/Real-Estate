<?php

namespace App\Policies;

use App\Models\Tenant;
use App\Models\User;

class TenantPolicy
{
    public function view(User $user, Tenant $tenant): bool
    {
        return $this->manages($user, $tenant);
    }

    public function update(User $user, Tenant $tenant): bool
    {
        return $this->manages($user, $tenant);
    }

    private function manages(User $user, Tenant $tenant): bool
    {
        return $user->isActive()
            && $user->isAgencyOwner()
            && (int) $user->tenant_id === (int) $tenant->id;
    }
}
