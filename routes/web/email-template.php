<?php

use App\Http\Controllers\Lead\EmailTemplateController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/email-template', 'as' => 'backoffice.email-template.'], function () {
    Route::group(['middleware' => 'permission:lead.view'], function () {
        Route::get('/fetch', [EmailTemplateController::class, 'fetch'])->name('fetch');
        Route::post('/preview/{id}', [EmailTemplateController::class, 'preview'])->name('preview');
    });

    Route::group(['middleware' => 'permission:lead.update'], function () {
        Route::post('/', [EmailTemplateController::class, 'store'])->name('store');
        Route::put('/{id}', [EmailTemplateController::class, 'update'])->name('update');
        Route::delete('/{id}', [EmailTemplateController::class, 'destroy'])->name('destroy');
    });
});
