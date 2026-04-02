<?php

use App\Http\Controllers\HandoffItem\HandoffItemController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/handoff-item', 'as' => 'backoffice.handoff-item.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [HandoffItemController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [HandoffItemController::class, 'store'])->name('store');
        Route::put('/{id}', [HandoffItemController::class, 'update'])->name('update');
        Route::patch('/{id}/toggle', [HandoffItemController::class, 'toggle'])->name('toggle');
        Route::delete('/{id}', [HandoffItemController::class, 'destroy'])->name('destroy');
    });
});
