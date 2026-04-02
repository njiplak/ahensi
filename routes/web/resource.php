<?php

use App\Http\Controllers\Resource\ResourceController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/resource', 'as' => 'backoffice.resource.'], function () {
    Route::group(['middleware' => 'permission:resource.view'], function () {
        Route::get('/', [ResourceController::class, 'index'])->name('index');
        Route::get('/fetch', [ResourceController::class, 'fetch'])->name('fetch');
    });
});
