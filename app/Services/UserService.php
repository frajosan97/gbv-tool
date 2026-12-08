<?php

namespace App\Services;

use App\Data\UserFilters;
use App\Models\Partner;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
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
     * Single source of eager-loaded relations for User.
     * Every screen (index, show, edit) uses this exact list, so
     * adding a relation only requires touching one place.
     *
     * @var array<int, string>
     */
    public const EAGER_LOAD = [
        'county:id,name',
        'subCounty:id,name',
        'ward:id,name',
        'village:id,name',
        'partner:id,organization_name',
        'roles:id,name',
    ];

    /**
     * Roles that only a Super Admin may hand out. Partners and
     * other non-super admins cannot mint platform-level admins.
     *
     * @var array<int, string>
     */
    private const PROTECTED_ROLES = [
        'Super Admin',
        'Admin',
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
        return $user->load(self::EAGER_LOAD);
    }

    /**
     * Partner lookup used by UserController (index/create/edit).
     * Kept here so the `organization_name` → `name` alias lives
     * next to EAGER_LOAD — both are the only places it's normalised.
     *
     * @return \Illuminate\Support\Collection<int, array{id: int, name: string}>
     */
    public function partnerLookups()
    {
        return Partner::orderBy('organization_name')
            ->get(['id', 'organization_name'])
            ->map(fn($p) => [
                'id' => $p->id,
                'name' => $p->organization_name,
            ])
            ->values();
    }

    /**
     * Create a new user inside a transaction, sync roles, then
     * dispatch Laravel's standard `Registered` event so every
     * listener (email verification, welcome mail, audit log…)
     * runs once the account is committed.
     *
     * @param array<string, mixed> $data
     */
    public function create(array $data, User $actor): User
    {
        $user = DB::transaction(function () use ($data) {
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

        // Fired AFTER commit: listeners see the persisted user + roles.
        event(new Registered($user));

        return $user;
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

    public function delete(User $user): void
    {
        $user->delete();
    }

    public function restore(User $user): void
    {
        $user->restore();
    }

    public function forceDelete(User $user): void
    {
        $user->forceDelete();
    }

    public function toggleActive(User $user): User
    {
        $user->update(['is_active' => !$user->is_active]);

        return $user;
    }

    /**
     * Roles the actor is allowed to assign.
     *
     * - Super Admin: everything.
     * - Everyone else: everything except PROTECTED_ROLES
     *   (so partners cannot mint Admins or Super Admins).
     *
     * @return \Illuminate\Support\Collection<int, string>
     */
    public function assignableRoles(User $actor)
    {
        $roles = Role::query()->orderBy('name')->pluck('name');

        if (!$actor->isSuperAdmin()) {
            $roles = $roles
                ->reject(fn(string $name) => in_array($name, self::PROTECTED_ROLES, true))
                ->values();
        }

        return $roles;
    }

    /**
     * Base query with scope + filters applied.
     *
     * Scope rule: a non–Super Admin only sees users that belong
     * to their own partner. We key off `partner_id`, not the
     * `Partner Admin` role (which doesn't exist in the seeder).
     */
    protected function baseQuery(UserFilters $filters, User $actor): Builder
    {
        $query = User::query()->with(self::EAGER_LOAD);

        // Trashed filter
        if ($filters->trashed === 'with') {
            $query->withTrashed();
        } elseif ($filters->trashed === 'only') {
            $query->onlyTrashed();
        }

        // Partner scoping
        if (!$actor->isSuperAdmin()) {
            if ($actor->partner_id === null) {
                // Non-super-admin without a partner: nothing to see.
                $query->whereRaw('1 = 0');
            } else {
                $query->where('partner_id', $actor->partner_id);
            }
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

        // Partner filter (only meaningful for Super Admin; harmless otherwise)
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