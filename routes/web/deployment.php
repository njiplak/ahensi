<?php

use App\Http\Controllers\Deployment\DeploymentController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/deployment', 'as' => 'backoffice.deployment.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [DeploymentController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [DeploymentController::class, 'store'])->name('store');
        Route::put('/{id}', [DeploymentController::class, 'update'])->name('update');
        Route::delete('/{id}', [DeploymentController::class, 'destroy'])->name('destroy');

        Route::post('/{deploymentId}/checklist', [DeploymentController::class, 'storeChecklistItem'])->name('checklist.store');
        Route::patch('/{deploymentId}/checklist/{itemId}/toggle', [DeploymentController::class, 'toggleChecklistItem'])->name('checklist.toggle');
        Route::delete('/{deploymentId}/checklist/{itemId}', [DeploymentController::class, 'destroyChecklistItem'])->name('checklist.destroy');
    });
});
