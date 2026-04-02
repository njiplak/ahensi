<?php

use App\Http\Controllers\Proposal\ProposalController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/proposal', 'as' => 'backoffice.proposal.'], function () {
    Route::group(['middleware' => 'permission:proposal.view'], function () {
        Route::get('/', [ProposalController::class, 'index'])->name('index');
        Route::get('/fetch', [ProposalController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:proposal.create'], function () {
        Route::get('/create', [ProposalController::class, 'create'])->name('create');
        Route::post('/', [ProposalController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::post('/destroy-bulk', [ProposalController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:proposal.update'], function () {
        Route::get('/{id}', [ProposalController::class, 'show'])->name('show');
        Route::put('/{id}', [ProposalController::class, 'update'])->name('update');
        Route::post('/{id}/mark-as-sent', [ProposalController::class, 'markAsSent'])->name('mark-as-sent');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::delete('/{id}', [ProposalController::class, 'destroy'])->name('destroy');
    });
});
