<?php

use App\Http\Controllers\Invoice\InvoiceController;
use App\Http\Controllers\Invoice\InvoiceGeneratorController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/invoice', 'as' => 'backoffice.invoice.'], function () {
    Route::group(['middleware' => 'permission:invoice.view'], function () {
        Route::get('/', [InvoiceController::class, 'index'])->name('index');
        Route::get('/fetch', [InvoiceController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:invoice.create'], function () {
        Route::get('/create', [InvoiceController::class, 'create'])->name('create');
        Route::post('/', [InvoiceController::class, 'store'])->name('store');
        Route::get('/generate/preview', [InvoiceGeneratorController::class, 'preview'])->name('generate.preview');
        Route::post('/generate', [InvoiceGeneratorController::class, 'store'])->name('generate.store');
    });

    Route::group(['middleware' => 'permission:invoice.delete'], function () {
        Route::post('/destroy-bulk', [InvoiceController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:invoice.update'], function () {
        Route::get('/{id}', [InvoiceController::class, 'show'])->name('show');
        Route::put('/{id}', [InvoiceController::class, 'update'])->name('update');
        Route::post('/{id}/mark-as-sent', [InvoiceController::class, 'markAsSent'])->name('mark-as-sent');
        Route::post('/{id}/mark-as-paid', [InvoiceController::class, 'markAsPaid'])->name('mark-as-paid');
        Route::post('/{id}/cancel', [InvoiceController::class, 'cancel'])->name('cancel');
    });

    Route::group(['middleware' => 'permission:invoice.delete'], function () {
        Route::delete('/{id}', [InvoiceController::class, 'destroy'])->name('destroy');
    });
});
