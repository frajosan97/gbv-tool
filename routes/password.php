<?php

use App\Http\Controllers\Auth\ForcedPasswordChangeController;
use Illuminate\Support\Facades\Route;

Route::middleware(['auth'])->group(function () {
    Route::get('password/change', [ForcedPasswordChangeController::class, 'edit'])
        ->name('password.change');

    Route::put('password/change', [ForcedPasswordChangeController::class, 'update'])
        ->middleware('throttle:6,1')
        ->name('password.change.update');
});