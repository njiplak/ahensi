<?php

use App\Http\Controllers\ProjectFile\ProjectFileController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/file', 'as' => 'backoffice.project-file.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [ProjectFileController::class, 'fetch'])->name('fetch');
        Route::get('/{id}/download', [ProjectFileController::class, 'download'])->name('download');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [ProjectFileController::class, 'store'])->name('store');
        Route::delete('/{id}', [ProjectFileController::class, 'destroy'])->name('destroy');
    });
});
