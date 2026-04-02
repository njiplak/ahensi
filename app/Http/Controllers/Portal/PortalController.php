<?php

namespace App\Http\Controllers\Portal;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\ClientComment;
use App\Models\ClientSurvey;
use App\Models\Milestone;
use App\Models\Project;
use Illuminate\Http\Request;
use Inertia\Inertia;

class PortalController extends Controller
{
    private function findClientByToken(string $token): Client
    {
        $client = Client::where('portal_token', $token)->first();
        abort_if(!$client, 404);
        return $client;
    }

    public function dashboard(string $token)
    {
        $client = $this->findClientByToken($token);

        $projects = $client->projects()
            ->whereIn('status', ['active', 'on_hold', 'completed'])
            ->withCount(['tasks', 'tasks as done_tasks_count' => function ($q) {
                $q->where('status', 'done');
            }, 'milestones'])
            ->orderByDesc('updated_at')
            ->get()
            ->map(function (Project $project) {
                $total = $project->tasks_count;
                $done = $project->done_tasks_count;
                return [
                    'id' => $project->id,
                    'code' => $project->code,
                    'name' => $project->name,
                    'status' => $project->status,
                    'start_date' => $project->start_date?->toDateString(),
                    'due_date' => $project->due_date?->toDateString(),
                    'completed_at' => $project->completed_at?->toIso8601String(),
                    'total_tasks' => $total,
                    'done_tasks' => $done,
                    'progress_percent' => $total > 0 ? round(($done / $total) * 100) : 0,
                    'milestones_count' => $project->milestones_count,
                ];
            });

        $recentInvoices = $client->invoices()
            ->where('status', '!=', 'draft')
            ->orderByDesc('issue_date')
            ->limit(5)
            ->get()
            ->map(fn ($inv) => [
                'id' => $inv->id,
                'code' => $inv->code,
                'token' => $inv->token,
                'title' => $inv->title,
                'status' => $inv->status,
                'issue_date' => $inv->issue_date?->toDateString(),
                'due_date' => $inv->due_date?->toDateString(),
                'total' => $inv->total,
                'is_overdue' => $inv->is_overdue,
            ]);

        $recentProposals = $client->proposals()
            ->where('status', '!=', 'draft')
            ->orderByDesc('created_at')
            ->limit(5)
            ->get()
            ->map(fn ($prop) => [
                'id' => $prop->id,
                'code' => $prop->code,
                'token' => $prop->token,
                'title' => $prop->title,
                'status' => $prop->status,
                'valid_until' => $prop->valid_until?->toDateString(),
                'total' => $prop->total,
                'created_at' => $prop->created_at->toIso8601String(),
            ]);

        $pendingSurveys = ClientSurvey::where('client_id', $client->id)
            ->whereNull('responded_at')
            ->with('project:id,name,code')
            ->get()
            ->map(fn ($s) => [
                'id' => $s->id,
                'project_name' => $s->project?->name,
                'project_code' => $s->project?->code,
            ]);

        return Inertia::render('portal/dashboard', [
            'client' => [
                'name' => $client->name,
                'contact_person' => $client->contact_person,
            ],
            'token' => $token,
            'projects' => $projects,
            'recentInvoices' => $recentInvoices,
            'recentProposals' => $recentProposals,
            'pendingSurveys' => $pendingSurveys,
        ]);
    }

    public function project(string $token, int $projectId)
    {
        $client = $this->findClientByToken($token);

        $project = $client->projects()
            ->where('id', $projectId)
            ->firstOrFail();

        $milestones = $project->milestones()
            ->withCount(['tasks', 'tasks as done_tasks_count' => function ($q) {
                $q->where('status', 'done');
            }])
            ->with(['clientComments' => function ($q) {
                $q->with('client:id,name');
            }])
            ->get()
            ->map(function (Milestone $milestone) {
                $total = $milestone->tasks_count;
                $done = $milestone->done_tasks_count;
                return [
                    'id' => $milestone->id,
                    'name' => $milestone->name,
                    'description' => $milestone->description,
                    'status' => $milestone->status,
                    'start_date' => $milestone->start_date?->toDateString(),
                    'due_date' => $milestone->due_date?->toDateString(),
                    'completed_at' => $milestone->completed_at?->toIso8601String(),
                    'approved_at' => $milestone->approved_at?->toIso8601String(),
                    'revision_requested_at' => $milestone->revision_requested_at?->toIso8601String(),
                    'approved_by' => $milestone->approved_by,
                    'revision_count' => $milestone->revision_count,
                    'total_tasks' => $total,
                    'done_tasks' => $done,
                    'progress_percent' => $total > 0 ? round(($done / $total) * 100) : 0,
                    'client_comments' => $milestone->clientComments->map(fn ($c) => [
                        'id' => $c->id,
                        'body' => $c->body,
                        'client' => $c->client ? ['id' => $c->client->id, 'name' => $c->client->name] : null,
                        'created_at' => $c->created_at->toIso8601String(),
                    ]),
                ];
            });

        $totalTasks = $milestones->sum('total_tasks');
        $doneTasks = $milestones->sum('done_tasks');

        return Inertia::render('portal/project', [
            'client' => [
                'name' => $client->name,
                'contact_person' => $client->contact_person,
            ],
            'token' => $token,
            'project' => [
                'id' => $project->id,
                'code' => $project->code,
                'name' => $project->name,
                'description' => $project->description,
                'status' => $project->status,
                'start_date' => $project->start_date?->toDateString(),
                'due_date' => $project->due_date?->toDateString(),
                'total_tasks' => $totalTasks,
                'done_tasks' => $doneTasks,
                'progress_percent' => $totalTasks > 0 ? round(($doneTasks / $totalTasks) * 100) : 0,
                'signed_off_at' => $project->signed_off_at?->toIso8601String(),
                'signed_off_by' => $project->signed_off_by,
            ],
            'milestones' => $milestones,
        ]);
    }

    public function invoices(string $token)
    {
        $client = $this->findClientByToken($token);

        $invoices = $client->invoices()
            ->where('status', '!=', 'draft')
            ->orderByDesc('issue_date')
            ->get()
            ->map(fn ($inv) => [
                'id' => $inv->id,
                'code' => $inv->code,
                'token' => $inv->token,
                'title' => $inv->title,
                'status' => $inv->status,
                'issue_date' => $inv->issue_date?->toDateString(),
                'due_date' => $inv->due_date?->toDateString(),
                'total' => $inv->total,
                'is_overdue' => $inv->is_overdue,
            ]);

        return Inertia::render('portal/invoices', [
            'client' => [
                'name' => $client->name,
                'contact_person' => $client->contact_person,
            ],
            'token' => $token,
            'invoices' => $invoices,
        ]);
    }

    public function proposals(string $token)
    {
        $client = $this->findClientByToken($token);

        $proposals = $client->proposals()
            ->where('status', '!=', 'draft')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($prop) => [
                'id' => $prop->id,
                'code' => $prop->code,
                'token' => $prop->token,
                'title' => $prop->title,
                'status' => $prop->status,
                'valid_until' => $prop->valid_until?->toDateString(),
                'total' => $prop->total,
                'created_at' => $prop->created_at->toIso8601String(),
            ]);

        return Inertia::render('portal/proposals', [
            'client' => [
                'name' => $client->name,
                'contact_person' => $client->contact_person,
            ],
            'token' => $token,
            'proposals' => $proposals,
        ]);
    }

    public function storeComment(Request $request, string $token, int $milestoneId)
    {
        $client = $this->findClientByToken($token);

        $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $milestone = Milestone::where('id', $milestoneId)
            ->whereHas('project', function ($q) use ($client) {
                $q->where('client_id', $client->id);
            })
            ->firstOrFail();

        ClientComment::create([
            'milestone_id' => $milestone->id,
            'client_id' => $client->id,
            'body' => $request->body,
        ]);

        return back();
    }

    public function approveMilestone(Request $request, string $token, int $milestoneId)
    {
        $client = $this->findClientByToken($token);

        $milestone = Milestone::where('id', $milestoneId)
            ->where('status', 'in_review')
            ->whereHas('project', function ($q) use ($client) {
                $q->where('client_id', $client->id);
            })
            ->firstOrFail();

        $milestone->update([
            'status' => 'approved',
            'approved_at' => now(),
            'approved_by' => $client->name,
        ]);

        return back();
    }

    public function requestRevision(Request $request, string $token, int $milestoneId)
    {
        $client = $this->findClientByToken($token);

        $request->validate([
            'body' => ['required', 'string', 'max:5000'],
        ]);

        $milestone = Milestone::where('id', $milestoneId)
            ->where('status', 'in_review')
            ->whereHas('project', function ($q) use ($client) {
                $q->where('client_id', $client->id);
            })
            ->firstOrFail();

        $milestone->update([
            'status' => 'revision_requested',
            'revision_requested_at' => now(),
            'revision_count' => $milestone->revision_count + 1,
        ]);

        ClientComment::create([
            'milestone_id' => $milestone->id,
            'client_id' => $client->id,
            'body' => $request->body,
        ]);

        return back();
    }

    public function handoff(string $token, int $projectId)
    {
        $client = $this->findClientByToken($token);

        $project = $client->projects()
            ->where('id', $projectId)
            ->firstOrFail();

        $items = $project->handoffItems()
            ->orderBy('category')
            ->orderBy('sort_order')
            ->get()
            ->map(fn ($item) => [
                'id' => $item->id,
                'category' => $item->category,
                'name' => $item->name,
                'value' => $item->value,
                'is_completed' => $item->is_completed,
            ]);

        return response()->json([
            'items' => $items,
        ]);
    }

    public function deployments(string $token, int $projectId)
    {
        $client = $this->findClientByToken($token);

        $project = $client->projects()
            ->where('id', $projectId)
            ->firstOrFail();

        $deployments = $project->deployments()
            ->with('checklistItems')
            ->orderBy('environment')
            ->get()
            ->map(fn ($d) => [
                'id' => $d->id,
                'environment' => $d->environment,
                'url' => $d->url,
                'status' => $d->status,
                'deployed_at' => $d->deployed_at?->toIso8601String(),
                'notes' => $d->notes,
                'checklist_items' => $d->checklistItems->map(fn ($i) => [
                    'id' => $i->id,
                    'name' => $i->name,
                    'is_completed' => $i->is_completed,
                ]),
            ]);

        return response()->json([
            'items' => $deployments,
        ]);
    }

    public function signOffProject(Request $request, string $token, int $projectId)
    {
        $client = $this->findClientByToken($token);

        $project = $client->projects()
            ->where('id', $projectId)
            ->firstOrFail();

        if ($project->signed_off_at) {
            return back();
        }

        $project->update([
            'signed_off_at' => now(),
            'signed_off_by' => $client->name,
            'status' => 'completed',
            'completed_at' => now(),
        ]);

        // Auto-create satisfaction survey for this project
        ClientSurvey::firstOrCreate(
            ['client_id' => $client->id, 'project_id' => $projectId],
            ['client_id' => $client->id, 'project_id' => $projectId],
        );

        return back();
    }

    public function submitSurvey(Request $request, string $token, int $surveyId)
    {
        $client = $this->findClientByToken($token);

        $request->validate([
            'rating' => ['required', 'integer', 'min:1', 'max:5'],
            'feedback' => ['nullable', 'string', 'max:5000'],
        ]);

        $survey = ClientSurvey::where('id', $surveyId)
            ->where('client_id', $client->id)
            ->whereNull('responded_at')
            ->firstOrFail();

        $survey->update([
            'rating' => $request->rating,
            'feedback' => $request->feedback,
            'responded_at' => now(),
        ]);

        return back();
    }
}
