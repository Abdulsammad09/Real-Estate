<?php

namespace App\Policies;

use App\Models\BlogPost;
use App\Models\User;

class BlogPostPolicy
{
    public function viewAny(User $user): bool
    {
        return $this->manages($user);
    }

    public function view(User $user, BlogPost $post): bool
    {
        return $this->owns($user, $post);
    }

    public function create(User $user): bool
    {
        return $this->manages($user);
    }

    public function update(User $user, BlogPost $post): bool
    {
        return $this->owns($user, $post);
    }

    public function delete(User $user, BlogPost $post): bool
    {
        return $this->owns($user, $post);
    }

    private function manages(User $user): bool
    {
        return $user->isActive() && $user->isAgencyOwner();
    }

    private function owns(User $user, BlogPost $post): bool
    {
        return $this->manages($user) && (int) $user->tenant_id === (int) $post->tenant_id;
    }
}
