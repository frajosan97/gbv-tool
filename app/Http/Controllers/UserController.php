<?php

namespace App\Http\Controllers;

use App\Data\UserFilters;
use App\Http\Requests\StoreUserRequest;
use App\Http\Requests\UpdateUserRequest;
use App\Http\Resources\UserResource;
use App\Models\County;
use App\Models\Partner;
use App\Models\SubCounty;
use App\Models\User;
use App\Services\UserService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function __construct(
        private readonly UserService $users,
    ) {
    }

    public function index(Request $request): Response
    {
        $this->authorize('viewAny', User::class);

        $actor = $request->user();
        $filters = UserFilters::fromRequest($request, UserService::ALLOWED_SORTS);

        return Inertia::render('users/index', [
            'users' => $this->users->paginate($filters, $actor),
            'filters' => $filters->toArray(),
            'lookups' => [
                'counties' => County::orderBy('name')->get(['id', 'name']),
                'partners' => Partner::orderBy('name')->get(['id', 'name']),
                'roles' => $this->users->assignableRoles($actor),
            ],
            'can' => [
                'create' => $actor->can('create', User::class),
                'manage' => $actor->can('create', User::class), // edit/delete/restore gate
            ],
        ]);
    }

    public function create(Request $request): Response
    {
        $this->authorize('create', User::class);

        $actor = $request->user();

        return Inertia::render('users/create', [
            'lookups' => [
                'counties' => County::orderBy('name')->get(['id', 'name']),
                'subCounties' => SubCounty::orderBy('name')->get(['id', 'name', 'county_id']),
                'partners' => Partner::orderBy('name')->get(['id', 'name']),
                'roles' => $this->users->assignableRoles($actor),
            ],
            'can' => [
                'create' => $actor->can('create', User::class),
            ],
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $user = $this->users->create($request->validated(), $request->user());

        return redirect()
            ->route('users.show', $user)
            ->with('success', 'User account created successfully.');
    }

    public function show(Request $request, User $user): Response
    {
        $this->authorize('view', $user);

        $user = $this->users->findForShow($user);
        $actor = $request->user();

        return Inertia::render('users/show', [
            'user' => (new UserResource($user))->resolve(),
            'can' => [
                'update' => $actor->can('update', $user),
                'delete' => $actor->can('delete', $user),
                'restore' => $actor->can('restore', $user),
            ],
        ]);
    }

    public function edit(Request $request, User $user): Response
    {
        $this->authorize('update', $user);

        $user = $this->users->findForShow($user);
        $actor = $request->user();

        return Inertia::render('users/edit', [
            'user' => (new UserResource($user))->resolve(),
            'lookups' => [
                'counties' => County::orderBy('name')->get(['id', 'name']),
                'subCounties' => SubCounty::orderBy('name')->get(['id', 'name', 'county_id']),
                'partners' => Partner::orderBy('name')->get(['id', 'name']),
                'roles' => $this->users->assignableRoles($actor),
            ],
            'can' => [
                'update' => $actor->can('update', $user),
                'delete' => $actor->can('delete', $user),
            ],
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $this->users->update($user, $request->validated(), $request->user());

        return redirect()
            ->route('users.show', $user)
            ->with('success', 'User account updated successfully.');
    }

    public function destroy(User $user): RedirectResponse
    {
        $this->authorize('delete', $user);

        $this->users->delete($user);

        return redirect()
            ->route('users.index')
            ->with('success', 'User deleted.');
    }

    public function restore(User $user): RedirectResponse
    {
        $this->authorize('restore', $user);

        $this->users->restore($user);

        return back()->with('success', 'User restored.');
    }

    public function toggleActive(Request $request, User $user): RedirectResponse
    {
        $this->authorize('update', $user);

        // Block self-deactivation to avoid lockout
        if ($request->user()->id === $user->id) {
            return back()->with('error', 'You cannot deactivate your own account.');
        }

        $this->users->toggleActive($user);

        return back()->with('success', $user->is_active
            ? 'User activated.'
            : 'User deactivated.');
    }
}