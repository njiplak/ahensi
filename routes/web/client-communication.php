<?php

use App\Http\Controllers\Client\ClientCommunicationController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:client.view'], 'prefix' => 'backoffice/client/{clientId}/communication', 'as' => 'backoffice.client-communication.'], function () {
    Route::get('/', [ClientCommunicationController::class, 'fetch'])->name('fetch');
    Route::post('/', [ClientCommunicationController::class, 'store'])->name('store');
    Route::delete('/{id}', [ClientCommunicationController::class, 'destroy'])->name('destroy');
});
