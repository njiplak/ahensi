<?php

use App\Http\Controllers\SaasStartup\SaasStartupController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/saas-startup', 'as' => 'backoffice.saas-startup.'], function () {
    Route::group(['middleware' => 'permission:saas-startup.view'], function () {
        Route::get('/', [SaasStartupController::class, 'index'])->name('index');
        Route::get('/fetch', [SaasStartupController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:saas-startup.create'], function () {
        Route::get('/create', [SaasStartupController::class, 'create'])->name('create');
        Route::post('/', [SaasStartupController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:saas-startup.delete'], function () {
        Route::post('/destroy-bulk', [SaasStartupController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:saas-startup.update'], function () {
        Route::get('/{id}', [SaasStartupController::class, 'show'])->name('show');
        Route::get('/{id}/edit', [SaasStartupController::class, 'edit'])->name('edit');
        Route::put('/{id}', [SaasStartupController::class, 'update'])->name('update');
        Route::put('/{id}/section', [SaasStartupController::class, 'updateSection'])->name('update-section');
        Route::post('/{id}/convert-to-lead', [SaasStartupController::class, 'convertToLead'])->name('convert-to-lead');
        Route::post('/{id}/analyze-section', [SaasStartupController::class, 'analyzeSection'])->name('analyze-section');
        Route::post('/{id}/analyze-overall', [SaasStartupController::class, 'analyzeOverall'])->name('analyze-overall');
    });

    Route::group(['middleware' => 'permission:saas-startup.delete'], function () {
        Route::delete('/{id}', [SaasStartupController::class, 'destroy'])->name('destroy');
    });
});
