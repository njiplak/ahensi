<?php

use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/dashboard', 'as' => 'backoffice.dashboard.'], function () {
    Route::get('/data', [DashboardController::class, 'data'])->name('data');
    Route::post('/set-goal', [DashboardController::class, 'setGoal'])->name('set-goal');
});
