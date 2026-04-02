<?php

use App\Http\Controllers\Lead\LeadFollowUpController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/lead/{leadId}/follow-up', 'as' => 'backoffice.lead-follow-up.'], function () {
    Route::group(['middleware' => 'permission:lead.view'], function () {
        Route::get('/fetch', [LeadFollowUpController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:lead.update'], function () {
        Route::post('/', [LeadFollowUpController::class, 'store'])->name('store');
        Route::patch('/{id}/toggle', [LeadFollowUpController::class, 'toggle'])->name('toggle');
        Route::delete('/{id}', [LeadFollowUpController::class, 'destroy'])->name('destroy');
    });
});
