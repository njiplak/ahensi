<?php

use App\Http\Controllers\Invoice\PublicInvoiceController;
use Illuminate\Support\Facades\Route;

Route::group(['prefix' => 'i', 'as' => 'public.invoice.'], function () {
    Route::get('/{token}', [PublicInvoiceController::class, 'show'])->name('show');
    Route::get('/{token}/pdf', [PublicInvoiceController::class, 'downloadPdf'])->name('pdf');
});
