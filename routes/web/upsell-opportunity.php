<?php

use App\Http\Controllers\Client\UpsellOpportunityController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:client.view'], 'prefix' => 'backoffice/client/{clientId}/upsell', 'as' => 'backoffice.upsell.'], function () {
    Route::get('/', [UpsellOpportunityController::class, 'fetch'])->name('fetch');
    Route::post('/', [UpsellOpportunityController::class, 'store'])->name('store');
    Route::patch('/{id}', [UpsellOpportunityController::class, 'update'])->name('update');
    Route::delete('/{id}', [UpsellOpportunityController::class, 'destroy'])->name('destroy');
});
