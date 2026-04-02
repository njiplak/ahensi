<?php

use App\Http\Controllers\RecurringTask\RecurringTaskController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/recurring-task', 'as' => 'backoffice.recurring-task.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/fetch', [RecurringTaskController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:task.create'], function () {
        Route::post('/', [RecurringTaskController::class, 'store'])->name('store');
        Route::put('/{id}', [RecurringTaskController::class, 'update'])->name('update');
        Route::delete('/{id}', [RecurringTaskController::class, 'destroy'])->name('destroy');
    });
});
