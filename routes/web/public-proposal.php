<?php

use App\Http\Controllers\Proposal\PublicProposalController;
use Illuminate\Support\Facades\Route;

Route::group(['prefix' => 'p', 'as' => 'public.proposal.'], function () {
    Route::get('/{token}', [PublicProposalController::class, 'show'])->name('show');
    Route::post('/{token}/accept', [PublicProposalController::class, 'accept'])->name('accept');
    Route::post('/{token}/reject', [PublicProposalController::class, 'reject'])->name('reject');
    Route::get('/{token}/pdf', [PublicProposalController::class, 'downloadPdf'])->name('pdf');
});
