# Phase 1 — Foundation

**Goal:** Manage clients, projects, tasks, and time. The minimum viable tool to run a digital agency day-to-day.

**Context:** Self-hosted solution — single agency install. No multi-tenancy. Users are agency team members. Clients are external companies/people.

**Progress:** 3/11 steps complete (Clients + Projects + Team Members done)

---

## Architecture Notes

The starter kit already provides:
- **Service layer pattern** — Contracts → Services → Controllers (keep using this)
- **Spatie Permission** — RBAC with roles/permissions (extend for agency roles)
- **Spatie Media Library** — File uploads (use for avatars, project files)
- **Spatie Query Builder** — Filtering/sorting on list pages
- **BaseService** — Pagination, bulk ops, media handling (inherit for all new services)
- **TanStack Table + shadcn/ui** — Data tables with filters (reuse pattern from Settings)

---

## Roles (extend existing Spatie Permission)

| Role | Description | Access |
|---|---|---|
| Owner | Agency owner | Full access to everything |
| Admin | Operations/finance | Full access except system settings |
| Project Manager | Manages projects & team | Assigned projects, team allocation, client communication |
| Member | Designer, developer, copywriter | Assigned tasks, own time entries |
| Viewer | Read-only stakeholder | Dashboard view only |

---

## Module 1: Clients (SELL) — ✅ IMPLEMENTED

### Data Model: `clients`

| Column | Type | Notes |
|---|---|---|
| id | bigint (auto) | Primary key |
| code | string(20) | Auto-generated unique code (e.g. CLT-0001) |
| type | string | individual, company (default: company) |
| name | string | Company or person name |
| industry | string, nullable | e.g. F&B, Education, Healthcare |
| email | string, nullable | Primary contact email |
| phone | string(30), nullable | Primary contact phone |
| website | string, nullable | Client's website URL |
| address | text, nullable | Full address |
| city | string, nullable | City for filtering |
| contact_person | string, nullable | Main point of contact name |
| contact_role | string, nullable | Their role/title |
| notes | text, nullable | Internal notes about the client |
| status | string | active, inactive, archived (default: active) |
| acquired_at | date, nullable | When client was acquired |
| created_by | foreign(users), nullable | Who created this record |
| created_at | timestamp | |
| updated_at | timestamp | |

### Features — ✅ IMPLEMENTED

| Feature | Status | Description |
|---|---|---|
| Client list | ✅ Done | Filterable/sortable table — search by name, filter by status/industry/city/type. Bulk delete. Status badges. |
| Client create/edit | ✅ Done | Form with all fields, type select (individual/company), status select, date picker |
| Client detail/edit | ✅ Done | Show route loads edit form with existing data |
| Bulk delete | ✅ Done | Bulk delete via checkbox selection |
| Client detail tabs | Not started | Overview tab with stats (total projects, total revenue, active projects) |
| Client avatar | Not started | Upload via Spatie Media Library |

### Screens — ✅ IMPLEMENTED

1. **Client List** (`/backoffice/client`) — ✅ Table with filters, search, bulk actions, status badges
2. **Client Create** (`/backoffice/client/create`) — ✅ Full form
3. **Client Edit** (`/backoffice/client/{id}`) — ✅ Edit form (show route)

### Permissions

```
client.view, client.create, client.update, client.delete
```

---

## Module 2: Projects (PLAN) — ✅ IMPLEMENTED

### Data Model: `projects`

| Column | Type | Notes |
|---|---|---|
| id | bigint (auto) | Primary key |
| code | string(20) | Auto-generated (e.g. PRJ-0001) |
| client_id | foreign(clients) | Which client this project belongs to |
| name | string | Project name |
| description | text, nullable | Project brief/overview |
| type | string | fixed_price, hourly, retainer (default: fixed_price) |
| status | string | draft, active, on_hold, completed, cancelled (default: draft) |
| priority | string | low, medium, high, urgent (default: medium) |
| budget_amount | decimal(15,2), nullable | Contracted amount (for fixed_price) or monthly retainer amount |
| hourly_rate | decimal(10,2), nullable | Default billable rate (for hourly projects) |
| estimated_hours | decimal(8,2), nullable | Estimated total hours |
| start_date | date, nullable | Planned start |
| due_date | date, nullable | Planned end/deadline |
| completed_at | timestamp, nullable | Actual completion date |
| created_by | foreign(users), nullable | Who created this project |
| created_at | timestamp | |
| updated_at | timestamp | |

### Data Model: `project_members` (pivot) — ✅ TABLE CREATED

| Column | Type | Notes |
|---|---|---|
| id | bigint (auto) | Primary key |
| project_id | foreign(projects) | cascadeOnDelete |
| user_id | foreign(users) | cascadeOnDelete |
| role | string | project_manager, member (default: member) |
| hourly_rate | decimal(10,2), nullable | Override rate for this member on this project (null = use project default or user default) |
| joined_at | date, nullable | When they joined this project |
| created_at | timestamp | |
| updated_at | timestamp | |

*Unique constraint on (project_id, user_id)*

### Features — ✅ PARTIALLY IMPLEMENTED

| Feature | Status | Description |
|---|---|---|
| Project list | ✅ Done | Filterable/sortable table — client name column, status/priority badges, type display, bulk delete |
| Project create/edit | ✅ Done | Form with client dropdown (active clients only), type/status/priority selects, budget/rate/hours fields, date pickers |
| Project detail/edit | ✅ Done | Show route loads edit form with existing data + client relation |
| Bulk delete | ✅ Done | Bulk delete via checkbox selection |
| Project members UI | Not started | Add/remove team members, assign project role (model + pivot table ready) |
| Project detail tabs | Not started | Overview with key metrics: progress %, hours logged, budget consumed |
| Status transitions | Not started | draft → active → on_hold/completed/cancelled (with validation) |
| My Projects | Not started | Filtered view showing only projects assigned to current user |

### Screens — ✅ PARTIALLY IMPLEMENTED

1. **Project List** (`/backoffice/project`) — ✅ Table with filters, status/priority badges, client name
2. **Project Create** (`/backoffice/project/create`) — ✅ Form with client dropdown
3. **Project Edit** (`/backoffice/project/{id}`) — ✅ Edit form (show route)
4. **Project Detail** (`/backoffice/project/{id}`) — Not started (tabs: Overview, Milestones, Tasks, Members)
5. **My Projects** (`/backoffice/my/projects`) — Not started

### Permissions

```
project.view, project.view_any, project.create, project.update, project.delete, project.manage_members
```

---

## Module 3: Milestones (PLAN)

### Data Model: `milestones`

| Column | Type | Notes |
|---|---|---|
| id | ulid | Primary key |
| project_id | foreign(projects) | Parent project |
| name | string | e.g. "Discovery", "Design", "Development", "QA", "Launch" |
| description | text, nullable | What this phase covers |
| status | enum | pending, in_progress, completed |
| sort_order | integer | Display order within project |
| start_date | date, nullable | Planned start |
| due_date | date, nullable | Planned end |
| completed_at | timestamp, nullable | Actual completion |
| created_at | timestamp | |
| updated_at | timestamp | |

### Features

| Feature | Description |
|---|---|
| Milestone list | Ordered list within project detail page |
| Milestone CRUD | Create, edit, reorder (drag-and-drop sort), delete |
| Milestone progress | Auto-calculated from child task completion percentage |
| Milestone status | Auto-transition: pending → in_progress (when first task starts) → completed (when all tasks done), or manual override |

### Screens

Milestones live within the **Project Detail** page as a tab/section — not a standalone page.

- **Milestone section** in Project Detail — collapsible list, each expandable to show child tasks
- **Milestone create/edit modal** — Quick form within project context

### Permissions

Inherits from project permissions — if you can edit the project, you can manage milestones.

---

## Module 4: Tasks (PRODUCE)

### Data Model: `tasks`

| Column | Type | Notes |
|---|---|---|
| id | ulid | Primary key |
| code | string(20) | Auto-generated per project (e.g. PRJ-0001-T001) |
| project_id | foreign(projects) | Parent project |
| milestone_id | foreign(milestones), nullable | Optional parent milestone |
| parent_id | foreign(tasks), nullable | For subtasks — self-referencing |
| title | string | Task name |
| description | text, nullable | Detailed description, acceptance criteria |
| status | enum | backlog, todo, in_progress, in_review, done, cancelled |
| priority | enum | low, medium, high, urgent |
| estimated_hours | decimal(6,2), nullable | Estimated effort |
| is_billable | boolean | Default true — whether time on this task is billable |
| sort_order | integer | Order within milestone or project |
| due_date | date, nullable | Task deadline |
| started_at | timestamp, nullable | When work actually started |
| completed_at | timestamp, nullable | When marked done |
| created_by | foreign(users) | Creator |
| created_at | timestamp | |
| updated_at | timestamp | |
| deleted_at | timestamp | Soft delete |

### Data Model: `task_assignees` (pivot)

| Column | Type | Notes |
|---|---|---|
| id | ulid | Primary key |
| task_id | foreign(tasks) | |
| user_id | foreign(users) | Assigned team member |
| assigned_at | timestamp | When assigned |
| created_at | timestamp | |
| updated_at | timestamp | |

### Features

| Feature | Description |
|---|---|
| Task list view | Table/list with filters — by status, assignee, milestone, priority, billable |
| Task board view | Kanban board — columns by status, drag-and-drop between columns |
| Task create/edit | Form with milestone selector, assignee multi-select, priority, dates |
| Task assignments | Assign multiple team members (must be project members first) |
| Task status transitions | Drag on kanban or manual select — timestamps auto-set (started_at, completed_at) |
| Subtasks | Tasks can have children (one level deep) — shows as checklist within parent |
| My Tasks | Personal task list across all projects for current user |
| Quick task create | Inline "add task" at bottom of kanban column or milestone |
| Bulk status change | Select multiple tasks → change status |
| Task filters | By project, milestone, assignee, status, priority, due date range, billable/non-billable |

### Screens

1. **Project Tasks — Board View** (`/backoffice/projects/{id}/tasks?view=board`) — Kanban within project
2. **Project Tasks — List View** (`/backoffice/projects/{id}/tasks?view=list`) — Table within project
3. **Task Detail** (`/backoffice/projects/{id}/tasks/{taskId}`) — Full detail with time entries, subtasks, comments (future)
4. **My Tasks** (`/backoffice/my/tasks`) — All tasks assigned to current user across projects, grouped by project

### Permissions

```
task.view, task.create, task.update, task.delete, task.assign
```

---

## Module 5: Time Tracking (PRODUCE)

### Data Model: `time_entries`

| Column | Type | Notes |
|---|---|---|
| id | ulid | Primary key |
| user_id | foreign(users) | Who logged the time |
| project_id | foreign(projects) | Which project |
| task_id | foreign(tasks), nullable | Which task (nullable for general project time) |
| description | string, nullable | What was done |
| is_billable | boolean | Billable or internal — defaults from task.is_billable |
| started_at | timestamp | Start time |
| ended_at | timestamp, nullable | End time (null = timer running) |
| duration_minutes | integer | Calculated or manually entered duration |
| hourly_rate | decimal(10,2), nullable | Snapshot of rate at time of entry — for invoicing |
| date | date | The work date (for reporting) |
| created_at | timestamp | |
| updated_at | timestamp | |

### Features

| Feature | Description |
|---|---|
| Start/stop timer | Click to start timer, click to stop — creates time entry |
| Manual entry | Log time after the fact — pick date, duration, project, task |
| Timer widget | Persistent timer in header/sidebar — shows running timer across pages |
| Daily timesheet | My day view — all time entries for today, edit inline, add new |
| Weekly timesheet | Grid view — days as columns, projects/tasks as rows, enter hours |
| Time entry list | All entries with filters — by project, user, date range, billable |
| Billable toggle | Mark entries as billable/non-billable, defaults from task setting |
| Edit/delete entries | Modify or remove time entries (own entries, or all if admin) |
| Daily/weekly totals | Show total hours per day and per week in timesheet views |
| Running timer indicator | Show in sidebar/header when a timer is active |

### Screens

1. **My Timesheet** (`/backoffice/my/timesheet`) — Daily/weekly view of current user's time
2. **Timer Widget** — Persistent component in app layout (header bar)
3. **Project Time Log** — Tab within Project Detail showing all time entries for that project
4. **Team Timesheet** (`/backoffice/timesheets`) — Admin view, all team members' time, filters by user/project/date

### Permissions

```
time_entry.view_own, time_entry.view_any, time_entry.create, time_entry.update_own, time_entry.update_any, time_entry.delete_own, time_entry.delete_any
```

---

## Module 6: Team Members (PLAN) — ✅ IMPLEMENTED

Extends the existing `users` table — no new table needed, but adds agency-specific fields.

### Schema Changes: add columns to `users` — ✅ DONE

| Column | Type | Notes |
|---|---|---|
| job_title | string, nullable | e.g. "Senior Designer", "Full Stack Developer" |
| department | string, nullable | e.g. Design, Engineering, Marketing |
| hourly_cost_rate | decimal(10,2), nullable | Internal cost rate — what the agency pays (for profitability calc) |
| billable_rate | decimal(10,2), nullable | Default billable rate when assigned to projects |
| capacity_hours_per_week | integer | Available hours per week, default 40 |
| employment_type | string | full_time, part_time, contract, freelance (default: full_time) |
| status | string | active, inactive (default: active) |
| phone | string(30), nullable | Contact number |
| joined_at | date, nullable | When they joined the agency |

### Features — ✅ IMPLEMENTED

| Feature | Status | Description |
|---|---|---|
| Team list | ✅ Done | Filterable/sortable table — name, email, job title, department, role badge, utilization bar (hours/week), status badge. Bulk delete. |
| Team member detail | ✅ Done | Detail page with profile card, rates card, utilization stats (week/month with billable split). Tabs: projects (with hours logged per project), time log (recent 20 entries). |
| Team member edit | ✅ Done | Full form with all fields, role assignment, password management. |
| Utilization overview | ✅ Done | Per-member utilization bar on list page (hours this week / capacity). Detailed week + month breakdown on detail page with billable ratio. |
| Invite team member | ✅ Done | Create form with password, role assignment. |
| Deactivate member | ✅ Done | Status field (active/inactive). Super admin protection — cannot deactivate last super admin. |

### Screens — ✅ IMPLEMENTED

1. **Team List** (`/backoffice/team`) — ✅ Table with filters, role badges, utilization column, status badges
2. **Team Member Detail** (`/backoffice/team/{id}`) — ✅ Profile, projects, time log, utilization stats
3. **Team Member Edit** (`/backoffice/team/{id}/edit`) — ✅ Edit profile, rates, capacity, role
4. **Invite Member** (`/backoffice/team/create`) — ✅ Create account form with role assignment

### Permissions

```
user.view, user.create, user.update, user.delete
```

---

## Dashboard (PLAN)

The backoffice landing page — replace the current empty dashboard with agency overview.

### Widgets

| Widget | Description |
|---|---|
| Active projects count | Number of projects with status = active |
| Overdue tasks | Tasks past due_date and not completed |
| My tasks today | Current user's tasks in_progress or todo |
| Running timer | Current active timer (if any) |
| Hours this week | Current user's total logged hours this week |
| Team utilization | Mini bar chart — each member's utilization % this week |
| Recent activity | Last 10 actions across projects (task completions, time entries, status changes) |
| Projects by status | Donut chart — draft/active/on_hold/completed |

### Screens

1. **Dashboard** (`/backoffice`) — Widget grid, responsive layout

---

## Navigation Structure

```
Sidebar:
├── Dashboard
├── My Work
│   ├── My Tasks
│   ├── My Projects
│   └── My Timesheet
├── Projects
│   └── [Project List → Project Detail with tabs]
├── Clients
│   └── [Client List → Client Detail]
├── Team
│   └── [Team List → Member Detail]
├── Timesheets (admin only)
│   └── [Team-wide timesheet view]
└── Settings (existing)
    ├── General
    ├── Roles
    └── Permissions
```

---

## Implementation Order

Build in this sequence — each step builds on the previous:

| Step | Module | Status | Reason |
|---|---|---|---|
| 1 | Users extension (team fields) | ✅ Done | Agency fields added: job_title, department, rates, capacity, employment_type, status, joined_at. |
| 2 | Clients | ✅ Done | Independent module. First new CRUD. Validates the pattern. |
| 3 | Projects | ✅ Done | Depends on Clients. Core entity everything else hangs off. |
| 4 | Milestones | Not started | Depends on Projects. Lightweight — just a nested CRUD. |
| 5 | Tasks (list view first) | Not started | Depends on Projects + Milestones. Core daily workflow. |
| 6 | Task assignments | Not started | Depends on Tasks + Project Members. Connect people to work. |
| 7 | Tasks (kanban board) | Not started | Depends on Tasks. The primary interface for daily work. |
| 8 | Time entries (manual) | Not started | Depends on Tasks + Projects. Start with manual time logging. |
| 9 | Timer (start/stop) | Not started | Depends on Time Entries. Add real-time timer capability. |
| 10 | My Work views | Not started | Depends on Tasks + Time. Personal filtered views. |
| 11 | Dashboard widgets | Not started | Depends on all above. Aggregate data into overview. |

---

## Summary

| Metric | Count |
|---|---|
| New tables | 7 (clients, projects, project_members, milestones, tasks, task_assignees, time_entries) |
| Tables created | 3 (clients, projects, project_members) |
| Tables remaining | 4 (milestones, tasks, task_assignees, time_entries) |
| Modified tables | 1 (users — agency fields added) ✅ |
| New screens | ~15 |
| Screens created | 7 (client list/form, project list/form/show, team list/detail/form) |
| Screens remaining | ~8 |
| New permissions | ~20 — not started |
| Models created | 3 (Client, Project, ProjectMember) |
| Models remaining | 4 (Milestone, Task, TaskAssignee, TimeEntry) |
