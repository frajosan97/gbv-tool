<?php

namespace App\Services;

use App\Data\UserFilters;
use App\Models\User;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Role;

class UserService
{
    /** Columns the table is allowed to sort by. */
    public const ALLOWED_SORTS = [
        'name',
        'email',
        'phone',
        'is_active',
        'last_login_at',
        'created_at',
    ];

    /**
     * Paginate users visible to the given actor.
     */
    public function paginate(UserFilters $filters, User $actor): LengthAwarePaginator
    {
        return $this->baseQuery($filters, $actor)
            ->paginate($filters->perPage)
            ->withQueryString();
    }

    /**
     * Eager-loaded user for the show / edit screens.
     */
    public function findForShow(User $user): User
    {
        return $user->load([
            'county:id,name',
            'subCounty:id,name',
            'ward:id,name',
            'village:id,name',
            'partner:id,name',
            'roles:id,name',
        ]);
    }

    /**
     * Create a new user inside a transaction and sync roles.
     *
     * @param array<string, mixed> $data
     */
    public function create(array $data, User $actor): User
    {
        return DB::transaction(function () use ($data, $actor) {
            $roles = $this->extractRoles($data);

            $user = User::create([
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'password' => Hash::make($data['password']),
                'county_id' => $data['county_id'] ?? null,
                'sub_county_id' => $data['sub_county_id'] ?? null,
                'ward_id' => $data['ward_id'] ?? null,
                'village_id' => $data['village_id'] ?? null,
                'partner_id' => $data['partner_id'] ?? null,
                'badge_number' => $data['badge_number'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
                'password_changed_at' => now(),
            ]);

            $user->syncRoles($roles);

            return $user;
        });
    }

    /**
     * Update an existing user and re-sync roles.
     *
     * @param array<string, mixed> $data
     */
    public function update(User $user, array $data, User $actor): User
    {
        return DB::transaction(function () use ($user, $data) {
            $roles = $this->extractRoles($data);

            $payload = [
                'name' => $data['name'],
                'email' => $data['email'],
                'phone' => $data['phone'],
                'county_id' => $data['county_id'] ?? null,
                'sub_county_id' => $data['sub_county_id'] ?? null,
                'ward_id' => $data['ward_id'] ?? null,
                'village_id' => $data['village_id'] ?? null,
                'partner_id' => $data['partner_id'] ?? null,
                'badge_number' => $data['badge_number'] ?? null,
                'is_active' => (bool) ($data['is_active'] ?? true),
            ];

            if (!empty($data['password'])) {
                $payload['password'] = Hash::make($data['password']);
                $payload['password_changed_at'] = now();
            }

            $user->update($payload);
            $user->syncRoles($roles);

            return $user;
        });
    }

    /**
     * Soft-delete a user.
     */
    public function delete(User $user): void
    {
        $user->delete();
    }

    /**
     * Restore a soft-deleted user.
     */
    public function restore(User $user): void
    {
        $user->restore();
    }

    /**
     * Force delete (removes avatar via model boot hook).
     */
    public function forceDelete(User $user): void
    {
        $user->forceDelete();
    }

    /**
     * Toggle a user's active flag.
     */
    public function toggleActive(User $user): User
    {
        $user->update(['is_active' => !$user->is_active]);

        return $user;
    }

    /**
     * Roles available for assignment (excludes super-admin unless actor is one).
     *
     * @return \Illuminate\Support\Collection<int, string>
     */
    public function assignableRoles(User $actor)
    {
        $roles = Role::query()->orderBy('name')->pluck('name');

        if (!$actor->isSuperAdmin()) {
            $roles = $roles->reject(fn($name) => $name === 'Super Admin')->values();
        }

        return $roles;
    }

    /**
     * Base query with scope + filters applied.
     */
    protected function baseQuery(UserFilters $filters, User $actor): Builder
    {
        $query = User::query()->with([
            'county:id,name',
            'subCounty:id,name',
            'ward:id,name',
            'village:id,name',
            'partner:id,name',
            'roles:id,name',
        ]);

        // Trashed filter
        if ($filters->trashed === 'with') {
            $query->withTrashed();
        } elseif ($filters->trashed === 'only') {
            $query->onlyTrashed();
        }

        // Partner admins only see users inside their own partner
        if ($actor->isPartnerAdmin() && $actor->partner_id) {
            $query->where('partner_id', $actor->partner_id);
        }

        // Search
        if ($filters->search !== '') {
            $term = '%' . $filters->search . '%';
            $query->where(function (Builder $q) use ($term) {
                $q->where('name', 'like', $term)
                    ->orWhere('email', 'like', $term)
                    ->orWhere('phone', 'like', $term)
                    ->orWhere('badge_number', 'like', $term);
            });
        }

        // Location hierarchy
        if ($filters->countyId !== '') {
            $query->where('county_id', $filters->countyId);
        }
        if ($filters->subCountyId !== '') {
            $query->where('sub_county_id', $filters->subCountyId);
        }
        if ($filters->wardId !== '') {
            $query->where('ward_id', $filters->wardId);
        }
        if ($filters->villageId !== '') {
            $query->where('village_id', $filters->villageId);
        }

        // Partner
        if ($filters->partnerId !== '') {
            $query->where('partner_id', $filters->partnerId);
        }

        // Role
        if ($filters->role !== '') {
            $query->whereHas('roles', fn(Builder $q) => $q->where('name', $filters->role));
        }

        // Active flag
        if ($filters->isActive !== '') {
            $query->where('is_active', (bool) $filters->isActive);
        }

        // Sort
        $query->orderBy($filters->sort, $filters->dir);

        return $query;
    }

    /**
     * Pull the role list out of the request payload.
     *
     * @param array<string, mixed> $data
     * @return array<int, string>
     */
    protected function extractRoles(array $data): array
    {
        return array_values(array_filter(
            (array) ($data['roles'] ?? []),
            fn($role) => is_string($role) && $role !== '',
        ));
    }
}