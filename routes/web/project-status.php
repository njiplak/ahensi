<?php

use App\Http\Controllers\ProjectStatus\ProjectStatusController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/status', 'as' => 'backoffice.project-status.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [ProjectStatusController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [ProjectStatusController::class, 'store'])->name('store');
        Route::put('/{id}', [ProjectStatusController::class, 'update'])->name('update');
        Route::post('/reorder', [ProjectStatusController::class, 'reorder'])->name('reorder');
        Route::post('/seed', [ProjectStatusController::class, 'seed'])->name('seed');
        Route::delete('/{id}', [ProjectStatusController::class, 'destroy'])->name('destroy');
    });
});
