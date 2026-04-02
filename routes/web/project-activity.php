<?php

use App\Http\Controllers\ProjectActivity\ProjectActivityController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/activity', 'as' => 'backoffice.project-activity.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [ProjectActivityController::class, 'fetch'])->name('fetch');
    });
});
