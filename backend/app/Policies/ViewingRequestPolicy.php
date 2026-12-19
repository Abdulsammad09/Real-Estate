<?php

namespace App\Policies;

use App\Models\User;
use App\Models\ViewingRequest;

class ViewingRequestPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive() && ($user->isAgencyOwner() || $user->isAgent());
    }

    public function view(User $user, ViewingRequest $viewingRequest): bool
    {
        return $this->owns($user, $viewingRequest);
    }

    public function update(User $user, ViewingRequest $viewingRequest): bool
    {
        return $this->owns($user, $viewingRequest);
    }

    private function owns(User $user, ViewingRequest $viewingRequest): bool
    {
        if (! $user->isActive() || (int) $user->tenant_id !== (int) $viewingRequest->tenant_id) {
            return false;
        }

        if ($user->isAgencyOwner()) {
            return true;
        }

        return $user->isAgent() && (int) $viewingRequest->agent_id === (int) $user->id;
    }
}
