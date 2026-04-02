<?php

use App\Http\Controllers\TimeEntry\TimeEntryController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth'], function () {
    // Time entries nested under project/task
    Route::group(['prefix' => 'backoffice/project/{projectId}/task/{taskId}/time-entry', 'as' => 'backoffice.time-entry.'], function () {
        Route::group(['middleware' => 'permission:time_entry.view'], function () {
            Route::get('/fetch', [TimeEntryController::class, 'fetch'])->name('fetch');
        });

        Route::group(['middleware' => 'permission:time_entry.create'], function () {
            Route::post('/', [TimeEntryController::class, 'store'])->name('store');
            Route::post('/timer-toggle', [TimeEntryController::class, 'timerToggle'])->name('timer-toggle');
        });

        Route::group(['middleware' => 'permission:time_entry.update'], function () {
            Route::put('/{id}', [TimeEntryController::class, 'update'])->name('update');
        });

        Route::group(['middleware' => 'permission:time_entry.delete'], function () {
            Route::delete('/{id}', [TimeEntryController::class, 'destroy'])->name('destroy');
        });
    });

    // Standalone timesheet
    Route::group(['prefix' => 'backoffice/timesheet', 'as' => 'backoffice.timesheet.'], function () {
        Route::group(['middleware' => 'permission:time_entry.view'], function () {
            Route::get('/', [TimeEntryController::class, 'timesheetIndex'])->name('index');
            Route::get('/fetch', [TimeEntryController::class, 'timesheetFetch'])->name('fetch');
        });
    });
});
