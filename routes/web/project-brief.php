<?php

use App\Http\Controllers\ProjectBrief\ProjectBriefController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/brief', 'as' => 'backoffice.project-brief.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [ProjectBriefController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [ProjectBriefController::class, 'save'])->name('save');
    });
});
