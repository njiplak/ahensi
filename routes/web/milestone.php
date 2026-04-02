<?php

use App\Http\Controllers\Milestone\MilestoneController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/milestone', 'as' => 'backoffice.milestone.'], function () {
    Route::group(['middleware' => 'permission:milestone.view'], function () {
        Route::get('/fetch', [MilestoneController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:milestone.create'], function () {
        Route::post('/', [MilestoneController::class, 'store'])->name('store');
    });

    Route::group(['middleware' => 'permission:milestone.update'], function () {
        Route::put('/{id}', [MilestoneController::class, 'update'])->name('update');
        Route::patch('/{id}/submit-review', [MilestoneController::class, 'submitReview'])->name('submit-review');
    });

    Route::group(['middleware' => 'permission:milestone.delete'], function () {
        Route::delete('/{id}', [MilestoneController::class, 'destroy'])->name('destroy');
        Route::post('/destroy-bulk', [MilestoneController::class, 'destroy_bulk'])->name('destroy-bulk');
    });
});
