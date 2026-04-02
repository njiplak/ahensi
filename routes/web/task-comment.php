<?php

use App\Http\Controllers\TaskComment\TaskCommentController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/project/{projectId}/task/{taskId}/comment', 'as' => 'backoffice.task-comment.'], function () {
    Route::group(['middleware' => 'permission:task.view'], function () {
        Route::get('/fetch', [TaskCommentController::class, 'fetch'])->name('fetch');
    });

    Route::group(['middleware' => 'permission:task.update'], function () {
        Route::post('/', [TaskCommentController::class, 'store'])->name('store');
        Route::put('/{id}', [TaskCommentController::class, 'update'])->name('update');
        Route::delete('/{id}', [TaskCommentController::class, 'destroy'])->name('destroy');
    });
});
