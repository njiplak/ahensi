<?php

use App\Http\Controllers\Portal\PortalController;
use Illuminate\Support\Facades\Route;

Route::group(['prefix' => 'portal', 'as' => 'portal.'], function () {
    Route::get('/{token}', [PortalController::class, 'dashboard'])->name('dashboard');
    Route::get('/{token}/project/{projectId}', [PortalController::class, 'project'])->name('project');
    Route::get('/{token}/invoices', [PortalController::class, 'invoices'])->name('invoices');
    Route::get('/{token}/proposals', [PortalController::class, 'proposals'])->name('proposals');
    Route::post('/{token}/milestone/{milestoneId}/comment', [PortalController::class, 'storeComment'])->name('comment.store');
    Route::post('/{token}/milestone/{milestoneId}/approve', [PortalController::class, 'approveMilestone'])->name('milestone.approve');
    Route::post('/{token}/milestone/{milestoneId}/request-revision', [PortalController::class, 'requestRevision'])->name('milestone.request-revision');
    Route::post('/{token}/project/{projectId}/sign-off', [PortalController::class, 'signOffProject'])->name('project.sign-off');
    Route::post('/{token}/survey/{surveyId}', [PortalController::class, 'submitSurvey'])->name('survey.submit');
    Route::get('/{token}/project/{projectId}/handoff', [PortalController::class, 'handoff'])->name('project.handoff');
    Route::get('/{token}/project/{projectId}/deployments', [PortalController::class, 'deployments'])->name('project.deployments');
});
