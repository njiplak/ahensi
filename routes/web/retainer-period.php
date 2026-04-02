<?php

use App\Http\Controllers\RetainerPeriod\RetainerPeriodController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:project.view'], 'prefix' => 'backoffice/project/{projectId}/retainer-period', 'as' => 'backoffice.retainer-period.'], function () {
    Route::get('/', [RetainerPeriodController::class, 'fetch'])->name('fetch');
    Route::post('/', [RetainerPeriodController::class, 'store'])->name('store');
    Route::post('/{periodId}/close', [RetainerPeriodController::class, 'close'])->name('close');
    Route::delete('/{periodId}', [RetainerPeriodController::class, 'destroy'])->name('destroy');
});
