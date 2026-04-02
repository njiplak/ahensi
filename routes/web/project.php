<?php

use App\Http\Controllers\Project\ProjectController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project', 'as' => 'backoffice.project.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/', [ProjectController::class, 'index'])->name('index');
        Route::get('/fetch', [ProjectController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.create'], function () {
        Route::get('/create', [ProjectController::class, 'create'])->name('create');
        Route::post('/', [ProjectController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:project.delete'], function () {
        Route::post('/destroy-bulk', [ProjectController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/{id}', [ProjectController::class, 'show'])->name('show');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::get('/{id}/edit', [ProjectController::class, 'edit'])->name('edit');
        Route::put('/{id}', [ProjectController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:project.delete'], function () {
        Route::delete('/{id}', [ProjectController::class, 'destroy'])->name('destroy');
    });
});
