<?php

use App\Http\Controllers\Client\AccountReviewController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:client.view']], function () {
    // Per-client reviews
    Route::group(['prefix' => 'backoffice/client/{clientId}/review', 'as' => 'backoffice.account-review.'], function () {
        Route::get('/', [AccountReviewController::class, 'fetch'])->name('fetch');
        Route::post('/', [AccountReviewController::class, 'store'])->name('store');
        Route::delete('/{id}', [AccountReviewController::class, 'destroy'])->name('destroy');
    });

    // Review templates (global)
    Route::group(['prefix' => 'backoffice/account-review-template', 'as' => 'backoffice.account-review-template.'], function () {
        Route::get('/', [AccountReviewController::class, 'templateIndex'])->name('index');
        Route::post('/', [AccountReviewController::class, 'templateStore'])->name('store');
        Route::delete('/{id}', [AccountReviewController::class, 'templateDestroy'])->name('destroy');
    });
});
