<?php

use App\Http\Controllers\RecurringInvoice\RecurringInvoiceController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/recurring-invoice', 'as' => 'backoffice.recurring-invoice.'], function () {
    Route::group(['middleware' => 'permission:invoice.view'], function () {
        Route::get('/fetch', [RecurringInvoiceController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:invoice.create'], function () {
        Route::post('/', [RecurringInvoiceController::class, 'store'])->name('store');
        Route::put('/{id}', [RecurringInvoiceController::class, 'update'])->name('update');
        Route::delete('/{id}', [RecurringInvoiceController::class, 'destroy'])->name('destroy');
    });
});
