<?php

use App\Http\Controllers\Client\ReferralController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:client.view'], 'prefix' => 'backoffice/client/{clientId}/referral', 'as' => 'backoffice.referral.'], function () {
    Route::get('/', [ReferralController::class, 'fetch'])->name('fetch');
    Route::post('/', [ReferralController::class, 'store'])->name('store');
    Route::patch('/{id}', [ReferralController::class, 'update'])->name('update');
    Route::delete('/{id}', [ReferralController::class, 'destroy'])->name('destroy');
});
