<?php

use App\Http\Controllers\Api\DashboardStatsController;
use App\Http\Controllers\Api\ResourceController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/resources', [ResourceController::class, 'index']);

// Route::middleware(['auth:sanctum'])->group(function () {
    Route::get('/dashboard/stats', DashboardStatsController::class);
// });