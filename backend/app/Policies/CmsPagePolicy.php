<?php

namespace App\Policies;

use App\Models\CmsPage;
use App\Models\User;

class CmsPagePolicy
{
    public function viewAny(User $user): bool
    {
        return $this->manages($user);
    }

    public function view(User $user, CmsPage $page): bool
    {
        return $this->owns($user, $page);
    }

    public function create(User $user): bool
    {
        return $this->manages($user);
    }

    public function update(User $user, CmsPage $page): bool
    {
        return $this->owns($user, $page);
    }

    public function delete(User $user, CmsPage $page): bool
    {
        return $this->owns($user, $page);
    }

    private function manages(User $user): bool
    {
        return $user->isActive() && $user->isAgencyOwner();
    }

    private function owns(User $user, CmsPage $page): bool
    {
        return $this->manages($user) && (int) $user->tenant_id === (int) $page->tenant_id;
    }
}
