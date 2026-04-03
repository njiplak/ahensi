<?php

use App\Http\Controllers\TaskDependency\TaskDependencyController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/task/{taskId}/dependency', 'as' => 'backoffice.task-dependency.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/fetch', [TaskDependencyController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:task.update'], function () {
        Route::post('/', [TaskDependencyController::class, 'store'])->name('store');
        Route::delete('/{id}', [TaskDependencyController::class, 'destroy'])->name('destroy');
    });
});
