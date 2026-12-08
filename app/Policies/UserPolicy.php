<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function viewAny(User $actor): bool
    {
        return $actor->isSuperAdmin() || $actor->isPartnerAdmin();
    }

    public function view(User $actor, User $target): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        return $actor->isPartnerAdmin()
            && $target->partner_id === $actor->partner_id;
    }

    public function create(User $actor): bool
    {
        return $actor->isSuperAdmin() || $actor->isPartnerAdmin();
    }

    public function update(User $actor, User $target): bool
    {
        return $this->view($actor, $target);
    }

    public function delete(User $actor, User $target): bool
    {
        if ($actor->id === $target->id) {
            return false; // never allow self-delete
        }

        return $this->view($actor, $target);
    }

    public function restore(User $actor, User $target): bool
    {
        return $this->view($actor, $target);
    }

    public function forceDelete(User $actor, User $target): bool
    {
        return $actor->isSuperAdmin() && $actor->id !== $target->id;
    }
}