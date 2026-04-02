<?php

use App\Http\Controllers\Contract\ContractController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/contract', 'as' => 'backoffice.contract.'], function () {
    Route::group(['middleware' => 'permission:proposal.view'], function () {
        Route::get('/', [ContractController::class, 'index'])->name('index');
        Route::get('/fetch', [ContractController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:proposal.create'], function () {
        Route::get('/create', [ContractController::class, 'create'])->name('create');
        Route::post('/', [ContractController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::post('/destroy-bulk', [ContractController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:proposal.update'], function () {
        Route::get('/{id}', [ContractController::class, 'show'])->name('show');
        Route::put('/{id}', [ContractController::class, 'update'])->name('update');
        Route::post('/{id}/mark-as-sent', [ContractController::class, 'markAsSent'])->name('mark-as-sent');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::delete('/{id}', [ContractController::class, 'destroy'])->name('destroy');
    });
});
