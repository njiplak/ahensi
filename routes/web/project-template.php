<?php

use App\Http\Controllers\ProjectTemplate\ProjectTemplateController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project-template', 'as' => 'backoffice.project-template.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/', [ProjectTemplateController::class, 'index'])->name('index');
        Route::get('/fetch', [ProjectTemplateController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.create'], function () {
        Route::get('/create', [ProjectTemplateController::class, 'create'])->name('create');
        Route::post('/', [ProjectTemplateController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::get('/{id}', [ProjectTemplateController::class, 'show'])->name('show');
        Route::put('/{id}', [ProjectTemplateController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:project.delete'], function () {
        Route::delete('/{id}', [ProjectTemplateController::class, 'destroy'])->name('destroy');
        Route::post('/destroy-bulk', [ProjectTemplateController::class, 'destroy_bulk'])->name('destroy-bulk');
    });
});
