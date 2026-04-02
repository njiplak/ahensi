<?php

use App\Http\Controllers\TaskTemplate\TaskTemplateController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/task-template', 'as' => 'backoffice.task-template.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/', [TaskTemplateController::class, 'index'])->name('index');
        Route::get('/fetch', [TaskTemplateController::class, 'fetch'])->name('fetch');
        Route::get('/{id}', [TaskTemplateController::class, 'show'])->name('show');
    });

    Route::group(['middleware' => 'permission:task.create'], function () {
        Route::post('/', [TaskTemplateController::class, 'store'])->name('store');
        Route::put('/{id}', [TaskTemplateController::class, 'update'])->name('update');
        Route::post('/{id}/apply', [TaskTemplateController::class, 'apply'])->name('apply');
        Route::delete('/{id}', [TaskTemplateController::class, 'destroy'])->name('destroy');
    });
});
