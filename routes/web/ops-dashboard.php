<?php

use App\Http\Controllers\OperationalDashboardController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:project.view'], 'prefix' => 'backoffice/ops-dashboard', 'as' => 'backoffice.ops-dashboard.'], function () {
    Route::get('/', [OperationalDashboardController::class, 'index'])->name('index');
    Route::get('/data', [OperationalDashboardController::class, 'data'])->name('data');
});
