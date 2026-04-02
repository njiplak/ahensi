<?php

use App\Http\Controllers\Lead\LeadContactController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/lead/{leadId}/contact', 'as' => 'backoffice.lead-contact.'], function () {
    Route::group(['middleware' => 'permission:lead.view'], function () {
        Route::get('/fetch', [LeadContactController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:lead.update'], function () {
        Route::post('/', [LeadContactController::class, 'store'])->name('store');
        Route::put('/{id}', [LeadContactController::class, 'update'])->name('update');
        Route::delete('/{id}', [LeadContactController::class, 'destroy'])->name('destroy');
    });
});
