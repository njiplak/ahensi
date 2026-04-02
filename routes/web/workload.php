<?php

use App\Http\Controllers\Workload\WorkloadController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => ['auth', 'permission:task.view'], 'prefix' => 'backoffice/workload', 'as' => 'backoffice.workload.'], function () {
    Route::get('/', [WorkloadController::class, 'index'])->name('index');
    Route::get('/fetch', [WorkloadController::class, 'fetch'])->name('fetch');
});
