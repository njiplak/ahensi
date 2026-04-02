<?php

use App\Http\Controllers\ProjectMember\ProjectMemberController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/member', 'as' => 'backoffice.project-member.'], function () {
    Route::group(['middleware' => 'permission:project.view'], function () {
        Route::get('/fetch', [ProjectMemberController::class, 'fetch'])->name('fetch');
        Route::get('/capacity-check/{userId}', [ProjectMemberController::class, 'capacityCheck'])->name('capacity-check');
    });

    Route::group(['middleware' => 'permission:project.update'], function () {
        Route::post('/', [ProjectMemberController::class, 'store'])->name('store');
        Route::put('/{id}', [ProjectMemberController::class, 'update'])->name('update');
        Route::delete('/{id}', [ProjectMemberController::class, 'destroy'])->name('destroy');
    });
});
