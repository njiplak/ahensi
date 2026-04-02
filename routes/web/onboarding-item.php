<?php

use App\Http\Controllers\OnboardingItem\OnboardingItemController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/client/{clientId}/onboarding-item', 'as' => 'backoffice.onboarding-item.'], function () {
    Route::group(['middleware' => 'permission:client.view'], function () {
        Route::get('/fetch', [OnboardingItemController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:client.update'], function () {
        Route::post('/', [OnboardingItemController::class, 'store'])->name('store');
        Route::patch('/{id}/toggle', [OnboardingItemController::class, 'toggle'])->name('toggle');
        Route::delete('/{id}', [OnboardingItemController::class, 'destroy'])->name('destroy');
    });
});
