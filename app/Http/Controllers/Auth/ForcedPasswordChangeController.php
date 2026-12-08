<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rules\Password;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class ForcedPasswordChangeController extends Controller
{
    public function edit(Request $request): Response
    {
        return Inertia::render('auth/password-change', [
            'user' => $request->user(),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $user = $request->user();

        $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => [
                'required',
                'confirmed',
                Password::min(12)
                    ->mixedCase()
                    ->numbers()
                    ->symbols()
                    ->uncompromised(),
                'different:current_password',
            ],
        ]);

        $user->forceFill([
            'password' => Hash::make($request->input('password')),
            // password_changed_at is set automatically by the saving hook,
            // but you can set it explicitly if you removed that hook:
            // 'password_changed_at' => now(),
        ])->save();

        return redirect()
            ->route('dashboard')
            ->with('success', 'Password updated.');
    }
}