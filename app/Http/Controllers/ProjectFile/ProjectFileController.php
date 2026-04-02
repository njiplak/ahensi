<?php

namespace App\Http\Controllers\ProjectFile;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\ProjectFile;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class ProjectFileController extends Controller
{
    public function fetch($projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $files = ProjectFile::where('project_id', $projectId)
            ->with('uploader:id,name')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn (ProjectFile $f) => [
                'id' => $f->id,
                'name' => $f->name,
                'original_name' => $f->original_name,
                'mime_type' => $f->mime_type,
                'size' => $f->size,
                'formatted_size' => $f->formatted_size,
                'category' => $f->category,
                'uploader_name' => $f->uploader?->name ?? '-',
                'created_at' => $f->created_at->toIso8601String(),
            ]);

        return response()->json(['items' => $files]);
    }

    public function store(Request $request, $projectId): JsonResponse
    {
        $project = Project::findOrFail($projectId);

        $request->validate([
            'file' => ['required', 'file', 'max:20480'],
            'category' => ['nullable', 'string', 'in:design,document,asset,general'],
        ]);

        $file = $request->file('file');
        $path = $file->store("projects/{$projectId}/files", 'local');

        $projectFile = ProjectFile::create([
            'project_id' => $projectId,
            'uploaded_by' => auth()->id(),
            'name' => $file->hashName(),
            'original_name' => $file->getClientOriginalName(),
            'path' => $path,
            'mime_type' => $file->getMimeType(),
            'size' => $file->getSize(),
            'category' => $request->category ?? 'general',
        ]);

        return response()->json(['message' => 'File uploaded.', 'data' => $projectFile], 201);
    }

    public function download($projectId, $id)
    {
        Project::findOrFail($projectId);
        $file = ProjectFile::where('project_id', $projectId)->where('id', $id)->firstOrFail();

        if (!Storage::disk('local')->exists($file->path)) {
            abort(404, 'File not found on disk.');
        }

        return Storage::disk('local')->download($file->path, $file->original_name);
    }

    public function destroy($projectId, $id): JsonResponse
    {
        Project::findOrFail($projectId);
        $file = ProjectFile::where('project_id', $projectId)->where('id', $id)->firstOrFail();

        Storage::disk('local')->delete($file->path);
        $file->delete();

        return response()->json(['message' => 'File deleted.']);
    }
}
