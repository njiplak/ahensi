<?php

namespace App\Http\Controllers\TaskComment;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\TaskComment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskCommentController extends Controller
{
    public function fetch($projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        $comments = $task->comments()
            ->with('user:id,name,email,job_title')
            ->orderBy('created_at', 'asc')
            ->get();

        return response()->json(['items' => $comments]);
    }

    public function store(Request $request, $projectId, $taskId): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();

        $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $comment = $task->comments()->create([
            'user_id' => auth()->id(),
            'body' => $request->body,
        ]);

        $comment->load('user:id,name,email,job_title');

        return response()->json(['message' => 'Comment added.', 'data' => $comment], 201);
    }

    public function update(Request $request, $projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $comment = $task->comments()->where('id', $id)->firstOrFail();

        if ($comment->user_id !== auth()->id()) {
            return response()->json(['message' => 'You can only edit your own comments.'], 403);
        }

        $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $comment->update(['body' => $request->body]);
        $comment->load('user:id,name,email,job_title');

        return response()->json(['message' => 'Comment updated.', 'data' => $comment]);
    }

    public function destroy($projectId, $taskId, $id): JsonResponse
    {
        $project = Project::findOrFail($projectId);
        $task = $project->tasks()->where('id', $taskId)->firstOrFail();
        $comment = $task->comments()->where('id', $id)->firstOrFail();

        if ($comment->user_id !== auth()->id()) {
            return response()->json(['message' => 'You can only delete your own comments.'], 403);
        }

        $comment->delete();

        return response()->json(['message' => 'Comment deleted.']);
    }
}
