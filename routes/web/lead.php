<?php

use App\Http\Controllers\Lead\LeadController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/lead', 'as' => 'backoffice.lead.'], function () {
    Route::group(['middleware' => 'permission:lead.view'], function () {
        Route::get('/', [LeadController::class, 'index'])->name('index');
        Route::get('/fetch', [LeadController::class, 'fetch'])->name('fetch');
        Route::get('/fetch-pipeline', [LeadController::class, 'fetchPipeline'])->name('fetch-pipeline');
        Route::get('/enriched-pipeline', [LeadController::class, 'enrichedPipeline'])->name('enriched-pipeline');
        Route::get('/source-analytics', [LeadController::class, 'sourceAnalytics'])->name('source-analytics');
        Route::get('/deal-analytics', [LeadController::class, 'dealAnalytics'])->name('deal-analytics');
        Route::get('/deal-velocity', [LeadController::class, 'dealVelocity'])->name('deal-velocity');
        Route::post('/check-duplicate', [LeadController::class, 'checkDuplicate'])->name('check-duplicate');
    });

    Route::group(['middleware' => 'permission:lead.create'], function () {
        Route::get('/create', [LeadController::class, 'create'])->name('create');
        Route::post('/', [LeadController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:lead.delete'], function () {
        Route::post('/destroy-bulk', [LeadController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:lead.update'], function () {
        Route::get('/{id}', [LeadController::class, 'show'])->name('show');
        Route::put('/{id}', [LeadController::class, 'update'])->name('update');
        Route::patch('/{id}/status', [LeadController::class, 'updateStatus'])->name('update-status');
    });

    Route::group(['middleware' => 'permission:lead.delete'], function () {
        Route::delete('/{id}', [LeadController::class, 'destroy'])->name('destroy');
    });
});
