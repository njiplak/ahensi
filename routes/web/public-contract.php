<?php

use App\Http\Controllers\Contract\PublicContractController;
use Illuminate\Support\Facades\Route;

Route::group(['prefix' => 'c', 'as' => 'public.contract.'], function () {
    Route::get('/{token}', [PublicContractController::class, 'show'])->name('show');
    Route::post('/{token}/sign', [PublicContractController::class, 'sign'])->name('sign');
    Route::get('/{token}/pdf', [PublicContractController::class, 'downloadPdf'])->name('pdf');
});
