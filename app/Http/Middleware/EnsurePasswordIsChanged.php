<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePasswordIsChanged
{
    /**
     * Routes that must remain reachable while the user is
     * being forced to change their password, otherwise they
     * hit a redirect loop.
     */
    private const ALLOWED_ROUTES = [
        'password.change',
        'password.change.update',
        'logout',
        'password.confirm',
        'password.confirm.store',
        'verification.notice',
        'verification.verify',
        'verification.send',
    ];

    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (!$user) {
            return $next($request);
        }

        $mustChange = is_null($user->password_changed_at);

        // Optional: uncomment to also force a rotation every 90 days.
        // $mustChange = $mustChange
        //     || ($user->password_changed_at?->lt(now()->subDays(90)) ?? true);

        if (!$mustChange) {
            return $next($request);
        }

        // Let the change-password endpoints through so the user
        // can actually complete the flow.
        if ($request->routeIs(...self::ALLOWED_ROUTES)) {
            return $next($request);
        }

        if ($request->expectsJson()) {
            return response()->json([
                'message' => 'You must change your password before continuing.',
            ], 423); // 423 Locked
        }

        return redirect()
            ->route('password.change')
            ->with('warning', 'You must change your password before continuing.');
    }
}