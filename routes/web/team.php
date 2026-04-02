<?php

use App\Http\Controllers\Team\TeamController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/team', 'as' => 'backoffice.team.'], function () {
    Route::group(['middleware' => 'permission:user.view'], function () {
        Route::get('/', [TeamController::class, 'index'])->name('index');
        Route::get('/fetch', [TeamController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:user.create'], function () {
        Route::get('/create', [TeamController::class, 'create'])->name('create');
        Route::post('/', [TeamController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:user.delete'], function () {
        Route::post('/destroy-bulk', [TeamController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:user.view'], function () {
        Route::get('/{id}', [TeamController::class, 'show'])->name('show');
    });

    Route::group(['middleware' => 'permission:user.update'], function () {
        Route::get('/{id}/edit', [TeamController::class, 'edit'])->name('edit');
        Route::put('/{id}', [TeamController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:user.delete'], function () {
        Route::delete('/{id}', [TeamController::class, 'destroy'])->name('destroy');
    });
});
