<?php

namespace App\Http\Controllers\Team;

use App\Contract\Team\TeamContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\TeamRequest;
use App\Models\Project;
use App\Models\TimeEntry;
use App\Utils\WebResponse;
use Carbon\Carbon;
use Illuminate\Support\Facades\Request;
use Inertia\Inertia;
use Spatie\Permission\Models\Role;

class TeamController extends Controller
{
    protected TeamContract $service;

    public function __construct(TeamContract $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return Inertia::render(component: 'team/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'email', 'status', 'department', 'employment_type', 'job_title'],
            allowedSorts: ['name', 'email', 'status', 'created_at'],
            withPaginate: true,
            relation: ['roles'],
            perPage: request()->get('per_page', 10),
        );

        if (is_array($data) && isset($data['items'])) {
            $weekStart = Carbon::now()->startOfWeek()->toDateString();
            $weekEnd = Carbon::now()->endOfWeek()->toDateString();

            $userIds = collect($data['items'])->pluck('id');

            $weeklyHours = TimeEntry::whereIn('user_id', $userIds)
                ->whereBetween('date', [$weekStart, $weekEnd])
                ->selectRaw('user_id, COALESCE(SUM(duration_minutes), 0) as total_minutes')
                ->groupBy('user_id')
                ->pluck('total_minutes', 'user_id');

            $data['items'] = collect($data['items'])->map(function ($member) use ($weeklyHours) {
                $totalMinutes = $weeklyHours[$member->id] ?? 0;
                $member->hours_this_week = round($totalMinutes / 60, 1);
                return $member;
            })->all();
        }

        return response()->json($data);
    }

    public function create()
    {
        return Inertia::render('team/form', [
            'roles' => $this->getRoles(),
        ]);
    }

    public function store(TeamRequest $request)
    {
        $payloads = $request->validated();
        $role = $payloads['role'] ?? [];
        unset($payloads['role'], $payloads['password_confirmation']);

        $data = $this->service->register($payloads, is_array($role) ? $role : [$role]);

        return WebResponse::response($data, 'backoffice.team.index');
    }

    public function show($id)
    {
        $member = $this->service->find($id, ['roles']);

        $projects = Project::whereHas('members', function ($q) use ($id) {
            $q->where('users.id', $id);
        })
            ->with(['client:id,name', 'members'])
            ->get()
            ->map(function ($project) use ($id) {
                $pivot = $project->members->where('id', $id)->first()?->pivot;
                $hoursLogged = TimeEntry::where('user_id', $id)
                    ->where('project_id', $project->id)
                    ->sum('duration_minutes') / 60;

                return [
                    'id' => $project->id,
                    'code' => $project->code,
                    'name' => $project->name,
                    'status' => $project->status,
                    'type' => $project->type,
                    'client_name' => $project->client?->name,
                    'role' => $pivot?->role ?? 'member',
                    'hourly_rate' => $pivot?->hourly_rate,
                    'hours_logged' => round($hoursLogged, 1),
                ];
            });

        $recentTimeEntries = TimeEntry::where('user_id', $id)
            ->with(['project:id,name,code', 'task:id,title'])
            ->orderByDesc('date')
            ->orderByDesc('created_at')
            ->limit(20)
            ->get();

        $now = Carbon::now();
        $weekStart = $now->copy()->startOfWeek()->toDateString();
        $weekEnd = $now->copy()->endOfWeek()->toDateString();
        $monthStart = $now->copy()->startOfMonth()->toDateString();
        $monthEnd = $now->copy()->endOfMonth()->toDateString();

        $weekStats = TimeEntry::where('user_id', $id)
            ->whereBetween('date', [$weekStart, $weekEnd])
            ->selectRaw('COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->selectRaw('COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes')
            ->first();

        $monthStats = TimeEntry::where('user_id', $id)
            ->whereBetween('date', [$monthStart, $monthEnd])
            ->selectRaw('COALESCE(SUM(duration_minutes), 0) as total_minutes')
            ->selectRaw('COALESCE(SUM(CASE WHEN is_billable = 1 THEN duration_minutes ELSE 0 END), 0) as billable_minutes')
            ->first();

        return Inertia::render('team/detail', [
            'member' => $member,
            'projects' => $projects,
            'recentTimeEntries' => $recentTimeEntries,
            'utilization' => [
                'hours_this_week' => round($weekStats->total_minutes / 60, 1),
                'hours_this_month' => round($monthStats->total_minutes / 60, 1),
                'billable_hours_this_week' => round($weekStats->billable_minutes / 60, 1),
                'billable_hours_this_month' => round($monthStats->billable_minutes / 60, 1),
                'capacity_per_week' => $member->capacity_hours_per_week,
            ],
        ]);
    }

    public function edit($id)
    {
        $data = $this->service->find($id, ['roles']);

        return Inertia::render('team/form', [
            'member' => $data,
            'roles' => $this->getRoles(),
        ]);
    }

    public function update(TeamRequest $request, $id)
    {
        $payloads = $request->validated();
        $role = $payloads['role'] ?? [];
        unset($payloads['role'], $payloads['password_confirmation']);

        $data = $this->service->updateMember($id, $payloads, is_array($role) ? $role : [$role]);

        return WebResponse::response($data, ['backoffice.team.show', ['id' => $id]]);
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);

        return WebResponse::response($data, 'backoffice.team.index');
    }

    public function destroy_bulk(Request $request)
    {
        $ids = $request->ids ?? [];

        if (in_array(auth()->id(), $ids)) {
            return back()->withErrors(['errors' => 'You cannot delete your own account.']);
        }

        $data = $this->service->bulkDeleteByIds($ids);

        return WebResponse::response($data, 'backoffice.team.index');
    }

    private function getRoles(): array
    {
        return Role::all()->map(fn ($role) => [
            'id' => $role->id,
            'name' => $role->name,
        ])->all();
    }
}
