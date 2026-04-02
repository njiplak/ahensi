<?php

use App\Http\Controllers\Expense\ExpenseController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/expense', 'as' => 'backoffice.expense.'], function () {
    Route::group(['middleware' => 'permission:expense.view'], function () {
        Route::get('/', [ExpenseController::class, 'index'])->name('index');
        Route::get('/fetch', [ExpenseController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:expense.create'], function () {
        Route::get('/create', [ExpenseController::class, 'create'])->name('create');
        Route::post('/', [ExpenseController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:expense.delete'], function () {
        Route::post('/destroy-bulk', [ExpenseController::class, 'destroy_bulk'])->name('destroy-bulk');
    });

    Route::group(['middleware' => 'permission:expense.update'], function () {
        Route::get('/{id}', [ExpenseController::class, 'show'])->name('show');
        Route::put('/{id}', [ExpenseController::class, 'update'])->name('update');
    });

    Route::group(['middleware' => 'permission:expense.delete'], function () {
        Route::delete('/{id}', [ExpenseController::class, 'destroy'])->name('destroy');
    });
});
