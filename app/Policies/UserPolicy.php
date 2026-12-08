<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    /** Anyone allowed to open the Users index. */
    public function viewAny(User $actor): bool
    {
        // Super Admin: anything. Partner: only their own org.
        return $actor->isSuperAdmin()
            || ($actor->partner_id !== null && $actor->can('view users'));
    }

    /** View a specific user. */
    public function view(User $actor, User $target): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        // Partner staff can only see users inside their own partner.
        return $actor->partner_id !== null
            && $actor->partner_id === $target->partner_id
            && $actor->can('view users');
    }

    /** Create a user. */
    public function create(User $actor): bool
    {
        return $actor->isSuperAdmin()
            || ($actor->partner_id !== null && $actor->can('manage users'));
    }

    /** Update an existing user. */
    public function update(User $actor, User $target): bool
    {
        if ($actor->isSuperAdmin()) {
            return true;
        }

        return $actor->partner_id !== null
            && $actor->partner_id === $target->partner_id
            && $actor->can('manage users');
    }

    /** Soft-delete. Never allow self-delete. */
    public function delete(User $actor, User $target): bool
    {
        if ($actor->id === $target->id) {
            return false;
        }

        if ($actor->isSuperAdmin()) {
            return true;
        }

        return $actor->partner_id !== null
            && $actor->partner_id === $target->partner_id
            && $actor->can('manage users');
    }

    /** Restore a soft-deleted user. */
    public function restore(User $actor, User $target): bool
    {
        return $this->update($actor, $target);
    }

    /** Hard delete — Super Admin only. */
    public function forceDelete(User $actor, User $target): bool
    {
        return $actor->isSuperAdmin() && $actor->id !== $target->id;
    }
}