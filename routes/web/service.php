<?php

use App\Http\Controllers\Service\ServiceController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/service', 'as' => 'backoffice.service.'], function () {
    Route::group(['middleware' => 'permission:service.view'], function () {
        Route::get('/', [ServiceController::class, 'index'])->name('index');
        Route::get('/fetch', [ServiceController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:service.create'], function () {
        Route::get('/create', [ServiceController::class, 'create'])->name('create');
        Route::post('/', [ServiceController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:service.delete'], function () {
        Route::post('/destroy-bulk', [ServiceController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:service.update'], function () {
        Route::get('/{id}', [ServiceController::class, 'show'])->name('show');
        Route::put('/{id}', [ServiceController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:service.delete'], function () {
        Route::delete('/{id}', [ServiceController::class, 'destroy'])->name('destroy');
    });
});
