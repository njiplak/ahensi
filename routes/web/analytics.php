<?php

use App\Http\Controllers\Analytics\AnalyticsController;
use Illuminate\Support\Facades\Route;

Route::group(['middleware' => 'auth', 'prefix' => 'backoffice/analytics', 'as' => 'backoffice.analytics.'], function () {
    Route::group(['middleware' => 'permission:resource.view'], function () {
        Route::get('/', [AnalyticsController::class, 'index'])->name('index');
        Route::get('/project-profitability', [AnalyticsController::class, 'projectProfitability'])->name('project-profitability');
        Route::get('/team-utilization', [AnalyticsController::class, 'teamUtilization'])->name('team-utilization');
        Route::get('/budget-vs-actual', [AnalyticsController::class, 'budgetVsActual'])->name('budget-vs-actual');
        Route::get('/billable-ratio', [AnalyticsController::class, 'billableRatio'])->name('billable-ratio');
        Route::get('/revenue-recognition', [AnalyticsController::class, 'revenueRecognition'])->name('revenue-recognition');
        Route::get('/client-ltv', [AnalyticsController::class, 'clientLtv'])->name('client-ltv');
        Route::get('/client-concentration', [AnalyticsController::class, 'clientConcentration'])->name('client-concentration');
        Route::get('/service-profitability', [AnalyticsController::class, 'serviceProfitability'])->name('service-profitability');
        Route::get('/team-performance', [AnalyticsController::class, 'teamPerformance'])->name('team-performance');
        Route::get('/revenue-forecasting', [AnalyticsController::class, 'revenueForecasting'])->name('revenue-forecasting');
        Route::get('/sales-pipeline', [AnalyticsController::class, 'salesPipeline'])->name('sales-pipeline');
    });
});
