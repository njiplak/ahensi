<?php

use App\Http\Controllers\Lead\LeadActivityController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/lead/{leadId}/activity', 'as' => 'backoffice.lead-activity.'], function () {
    Route::group(['middleware' => 'permission:lead.view'], function () {
        Route::get('/fetch', [LeadActivityController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:lead.update'], function () {
        Route::post('/', [LeadActivityController::class, 'store'])->name('store');
        Route::delete('/{id}', [LeadActivityController::class, 'destroy'])->name('destroy');
    });
});
