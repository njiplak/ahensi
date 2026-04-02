<?php

use App\Http\Controllers\Subtask\SubtaskController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/task/{taskId}/subtask', 'as' => 'backoffice.subtask.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/fetch', [SubtaskController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:task.update'], function () {
        Route::post('/', [SubtaskController::class, 'store'])->name('store');
        Route::patch('/{id}/toggle', [SubtaskController::class, 'toggle'])->name('toggle');
        Route::put('/{id}', [SubtaskController::class, 'update'])->name('update');
        Route::delete('/{id}', [SubtaskController::class, 'destroy'])->name('destroy');
    });
});
