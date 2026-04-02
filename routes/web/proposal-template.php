<?php

use App\Http\Controllers\ProposalTemplate\ProposalTemplateController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/proposal-template', 'as' => 'backoffice.proposal-template.'], function () {
    Route::group(['middleware' => 'permission:proposal.view'], function () {
        Route::get('/', [ProposalTemplateController::class, 'index'])->name('index');
        Route::get('/fetch', [ProposalTemplateController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:proposal.create'], function () {
        Route::get('/create', [ProposalTemplateController::class, 'create'])->name('create');
        Route::post('/', [ProposalTemplateController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::post('/destroy-bulk', [ProposalTemplateController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:proposal.update'], function () {
        Route::get('/{id}', [ProposalTemplateController::class, 'show'])->name('show');
        Route::put('/{id}', [ProposalTemplateController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:proposal.delete'], function () {
        Route::delete('/{id}', [ProposalTemplateController::class, 'destroy'])->name('destroy');
    });
});
