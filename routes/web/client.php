<?php

use App\Http\Controllers\Client\ClientController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/client', 'as' => 'backoffice.client.'], function () {
    Route::group(['middleware' => 'permission:client.view'], function () {
        Route::get('/', [ClientController::class, 'index'])->name('index');
        Route::get('/fetch', [ClientController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:client.create'], function () {
        Route::get('/create', [ClientController::class, 'create'])->name('create');
        Route::post('/', [ClientController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:client.delete'], function () {
        Route::post('/destroy-bulk', [ClientController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:client.update'], function () {
        Route::get('/{id}', [ClientController::class, 'show'])->name('show');
        Route::put('/{id}', [ClientController::class, 'update'])->name('update');
        Route::post('/{id}/regenerate-token', [ClientController::class, 'regenerateToken'])->name('regenerate-token');
    });

    Route::group(['middleware' => 'permission:client.delete'], function () {
        Route::delete('/{id}', [ClientController::class, 'destroy'])->name('destroy');
    });
});
