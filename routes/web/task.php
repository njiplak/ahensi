<?php

use App\Http\Controllers\Task\TaskController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/task', 'as' => 'backoffice.task.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/fetch', [TaskController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:task.create'], function () {
        Route::post('/', [TaskController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:task.update'], function () {
        Route::put('/{id}', [TaskController::class, 'update'])->name('update');
        Route::patch('/{id}/status', [TaskController::class, 'updateStatus'])->name('update-status');
        Route::post('/reorder', [TaskController::class, 'reorder'])->name('reorder');
    });

    Route::group(['middleware' => 'permission:task.delete'], function () {
        Route::delete('/{id}', [TaskController::class, 'destroy'])->name('destroy');
        Route::post('/destroy-bulk', [TaskController::class, 'destroy_bulk'])->name('destroy-bulk');
    });
});
