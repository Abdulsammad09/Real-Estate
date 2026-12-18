<?php

namespace App\Policies;

use App\Models\Property;
use App\Models\User;

class PropertyPolicy
{
    public function viewAny(User $user): bool
    {
        return $user->isActive() && ($user->isAgencyOwner() || $user->isAgent());
    }

    public function view(User $user, Property $property): bool
    {
        return $this->owns($user, $property);
    }

    public function create(User $user): bool
    {
        return $user->isActive() && ($user->isAgencyOwner() || $user->isAgent());
    }

    public function update(User $user, Property $property): bool
    {
        return $this->owns($user, $property);
    }

    public function delete(User $user, Property $property): bool
    {
        return $this->owns($user, $property);
    }

    private function owns(User $user, Property $property): bool
    {
        if (! $user->isActive() || (int) $user->tenant_id !== (int) $property->tenant_id) {
            return false;
        }

        if ($user->isAgencyOwner()) {
            return true;
        }

        return $user->isAgent() && (int) $property->agent_id === (int) $user->id;
    }
}
