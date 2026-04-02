<?php

use App\Http\Controllers\Lead\PublicLeadController;
use Illuminate\Support\Facades\Route;

Route::get('/inquiry', [PublicLeadController::class, 'show'])->name('inquiry.show');
Route::post('/inquiry', [PublicLeadController::class, 'store'])->name('inquiry.store');
