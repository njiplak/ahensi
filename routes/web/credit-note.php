<?php

use App\Http\Controllers\CreditNote\CreditNoteController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/credit-note', 'as' => 'backoffice.credit-note.'], function () {
    Route::group(['middleware' => 'permission:invoice.view'], function () {
        Route::get('/', [CreditNoteController::class, 'index'])->name('index');
        Route::get('/fetch', [CreditNoteController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:invoice.create'], function () {
        Route::post('/', [CreditNoteController::class, 'store'])->name('store');
        Route::put('/{id}', [CreditNoteController::class, 'update'])->name('update');
        Route::post('/{id}/issue', [CreditNoteController::class, 'issue'])->name('issue');
        Route::post('/{id}/void', [CreditNoteController::class, 'void'])->name('void');
        Route::delete('/{id}', [CreditNoteController::class, 'destroy'])->name('destroy');
    });
});
