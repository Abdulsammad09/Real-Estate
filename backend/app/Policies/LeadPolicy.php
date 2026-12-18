<?php

namespace App\Policies;

use App\Models\Lead;
use App\Models\User;

class LeadPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive() && ($user->isAgencyOwner() || $user->isAgent());
    }

    public function view(User $user, Lead $lead): bool
    {
        return $this->owns($user, $lead);
    }

    public function update(User $user, Lead $lead): bool
    {
        return $this->owns($user, $lead);
    }

    public function assign(User $user, Lead $lead): bool
    {
        return $user->isActive()
            && $user->isAgencyOwner()
            && (int) $user->tenant_id === (int) $lead->tenant_id;
    }

    public function addNote(User $user, Lead $lead): bool
    {
        return $this->owns($user, $lead);
    }

    public function export(User $user): bool
    {
        return $user->isActive() && ($user->isAgencyOwner() || $user->isAgent());
    }

    private function owns(User $user, Lead $lead): bool
    {
        if (! $user->isActive() || (int) $user->tenant_id !== (int) $lead->tenant_id) {
            return false;
        }

        if ($user->isAgencyOwner()) {
            return true;
        }

        return $user->isAgent() && (int) $lead->agent_id === (int) $user->id;
    }
}
