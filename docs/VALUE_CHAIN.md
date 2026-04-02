# Vertical Value Chain — Digital Agency Management Platform

## Current Stance (as of 2026-04-02)

```
 ACQUIRE ── SCOPE ──── SELL ──── PLAN ──── PRODUCE ──── DELIVER ──── BILL ──── RETAIN ── ANALYZE
 ███████    ███████     ██████░   ███████   ███████       ███████       ███████  ███████    ███████
 100%       100%       86%      100%      100%         100%         100%     100%      100%
```

---

## 0. ACQUIRE — 100%

Generate leads, attract prospects, and fill the sales pipeline.

| Feature | Status | Notes |
|---|---|---|
| Lead/prospect database | Done | Full CRUD with list (filterable/sortable), create/edit form. Fields: code, company_name, contact_name, contact_role, email, phone, website, industry, source, status (inquiry/qualified/proposal_sent/negotiating/won/lost), estimated_value, assigned_to (user), notes. Assignee relation loaded. |
| Lead pipeline stages | Done | Kanban board view on lead index page with drag-drop between 6 status columns (Inquiry → Qualified → Proposal Sent → Negotiating → Won → Lost). View toggle (Table/Pipeline/Analytics). Column headers show lead count and total pipeline value. Cards display company name, contact, estimated value (IDR), source badge, assignee avatar, lead score badge. PATCH endpoint for status-only updates. Auto-logs status changes to activity log. |
| Inbound inquiry form | Done | Public form at `/inquiry` (no auth). Fields: company name, contact name, email, phone, industry, estimated budget, message. Auto-creates Lead with status=inquiry, source=organic, auto-generated code (LD-XXXX). Success screen after submission. Clean standalone page matching portal aesthetic. |
| Lead source tracking | Done | Analytics view on lead index page. Single optimized query grouped by source+status. Summary cards (total leads, pipeline value, won deals, conversion rate). Horizontal bar chart (Recharts) showing total vs won per source. Breakdown table with per-source counts, values, conversion rates. Color-coded conversion rates (green > 30%, orange > 10%, red ≤ 10%). |
| Activity log per lead | Done | `lead_activities` table (lead_id, user_id, type, description, metadata JSON, created_at). Manual types: note, call, email, meeting. System types: status_change, assignment_change. Timeline component on lead edit page with type-specific icons and color coding. Add form with type selector + textarea (Ctrl+Enter to send). Delete own manual entries on hover. System entries are immutable and visually muted. Auto-logs status and assignment changes from LeadController update() and updateStatus(). |
| Lead scoring | Done | Auto-computed score (0-100) per lead, calculated on-the-fly (not stored). 5 weighted factors: Estimated Value (25%, logarithmic scale), Data Completeness (20%, filled optional fields / 9), Source Quality (20%, static weights per source), Engagement (20%, activity count × 10), Recency (15%, days since last touch). Score card on lead edit page with progress bars per factor. Score badge on pipeline cards (color-coded: green ≥ 70, orange ≥ 40, red < 40). Uses `withCount('activities')` in pipeline to avoid N+1 queries. |
| Lead follow-ups | Done | `lead_follow_ups` table (lead_id, assigned_to, type, note, due_date, completed_at, created_by). Types: call, email, meeting, send_proposal, other. Checklist UI on lead edit page with add form, complete toggle, delete. Overdue/pending badges. Pipeline cards show overdue follow-up count badge. |
| Win/loss reasons | Done | Structured reasons when marking lead as won or lost. Won reasons: referral_trust, portfolio_fit, price_competitive, relationship, technical_expertise, other. Lost reasons: price_too_high, chose_competitor, went_cold, scope_mismatch, timing, budget_cut, other. Win/loss dialog on pipeline drag-drop. Reason breakdown charts in deal analytics (horizontal bars showing count + value per reason). Recent lost table shows reason column. |
| Stale lead detection | Done | Per-stage thresholds: inquiry 3d, qualified 5d, proposal_sent 7d, negotiating 10d. Computed from last activity or updated_at. Pipeline cards show warning (orange ring, threshold-1 day) and stale (red ring, at/past threshold) indicators with day count badges. Column headers show stale count with warning icon. |
| Contact roles per lead | Done | `lead_contacts` table (lead_id, name, role, email, phone, is_primary). Roles: decision_maker, technical, billing, champion, contact. CRUD UI on lead edit page with role badges, primary contact crown icon, edit/delete on hover. Setting primary auto-unsets previous. |
| Multi-currency support | Done | `currency` field (char 3, default IDR) on leads and proposals. Currency selector on lead form and proposal form. Currency-aware formatting throughout pipeline, list, analytics. Supported: IDR, USD, SGD, AUD, EUR, GBP, MYR. |
| Sales forecast view | Done | Forecast tab on lead index page. Pulls from `/analytics/revenue-forecasting` endpoint. Summary cards: total forecast (90d), pipeline value (raw + weighted), historical win rate, contracted revenue. Revenue breakdown bars (weighted pipeline, retainers, milestones, recurring). Pipeline-by-stage table with raw value, weight %, weighted value. Bar chart comparing raw vs weighted per stage. |
| Sales dashboard ("My Day") | Done | Full dashboard at `/backoffice` replacing placeholder. Widgets: today's follow-ups (toggleable), overdue follow-ups, upcoming (7d), stale leads list, pipeline summary bar chart, revenue goal progress (monthly + quarterly with progress bars, configurable via settings), recent wins/losses feed, pending proposals with "viewed" badge, lost deal re-engagement candidates (90d+ old, sorted by value), win rate trend (90d vs prior 90d with delta). Goal stored in settings table. |
| Quick-log from pipeline | Done | Plus button on pipeline cards (hover reveal). Opens inline popup with activity type selector (note/call/email/meeting) + textarea. Ctrl+Enter to submit. Logs activity without navigating to lead page. |
| Email templates | Done | `email_templates` table (name, category, subject, body, is_active, created_by). Categories: intro, follow_up, proposal, closing, re_engagement, general. Merge fields: {company}, {contact}, {value}, {currency}, {source}, {industry}. CRUD on lead edit page (collapsible section). Preview endpoint merges template with lead data. Copy-to-clipboard for merged output. |
| Proposal view tracking on pipeline | Done | Pipeline cards show eye icon badge when linked proposal has been viewed. Uses existing `viewed_at` from Proposal model. |
| Lead duplicate detection | Done | Debounced check (500ms) on company_name and email when creating new lead. POST to `/check-duplicate` searches by LIKE on company_name (≥3 chars) and exact match on email (≥5 chars). Warning banner shows matching leads with code, name, contact, match type (name/email), and status. Click navigates to existing lead. |
| Deal velocity analytics | Done | Velocity tab on lead index page. Computes avg/median days per stage for won leads by analyzing status_change activity transitions. Summary cards: avg deal cycle, slowest stage, bottleneck count. Bar chart: avg vs median days per stage. Table: stage, avg, median, transition count. Bottleneck table: active leads spending more time than stage average, sorted by days, with click-to-navigate. |
| Win probability per lead | Done | Computed per active lead on enriched pipeline. Formula: (stage_weight × 0.5) + (source_conversion_rate × 0.3) + (lead_score/100 × 0.2). Stage weights: inquiry 10%, qualified 25%, proposal_sent 50%, negotiating 75%. Source conversion from historical data. Displayed as percentage on pipeline cards with color coding (green ≥60%, orange ≥30%, red <30%). |
| Next best action suggestions | Done | Computed per active lead. Logic: overdue follow-up → urgent "Complete overdue follow-up"; stale past threshold → warning with stage-specific action; no pending follow-up → info with stage-specific suggestion. Displayed as colored banner on pipeline cards (red/orange/blue). |
| Revenue goal tracker | Done | Monthly + quarterly targets stored in settings table (`sales_revenue_goal` key, JSON). Set via dashboard form with currency selector. Progress bars on dashboard (color-coded: green ≥100%, blue ≥70%, orange ≥40%, red <40%). Summary cards show won amounts and percentage of goal. |
| Lost deal re-engagement | Done | Dashboard widget showing leads lost 90+ days ago, sorted by estimated value desc, limited to 5. Shows company name, lost reason badge, days since lost, estimated value. Click navigates to lead page for re-engagement. |

### What to develop first in ACQUIRE
1. ~~**Lead/prospect database** — Foundation. Can't manage a pipeline without a place to store prospects.~~
2. ~~**Lead pipeline stages** — Visualize where each prospect sits. Drives daily sales activity.~~
3. ~~**Inbound inquiry form** — Capture website leads directly into the pipeline. Low effort, immediate ROI.~~
4. ~~**Lead source tracking** — Know which channels produce deals. Informs marketing spend.~~
5. ~~**Activity log per lead** — Full context before every client interaction. Prevents dropped balls.~~
6. ~~**Lead scoring** — Prioritization layer. Build after enough data exists to score meaningfully.~~
7. ~~**Lead follow-ups** — Prevents leads from dying of neglect. Due dates + overdue alerts.~~
8. ~~**Win/loss reasons** — Learn why deals close or die. Informs strategy.~~
9. ~~**Stale lead detection** — Visual pipeline rot alarm. Surfaces neglected leads.~~
10. ~~**Contact roles per lead** — Track decision makers vs contacts. Prevents miscommunication.~~
11. ~~**Multi-currency support** — Quote in client's currency. Required for international deals.~~
12. ~~**Sales forecast view** — Revenue projection from pipeline + contracts. Cash flow visibility.~~
13. ~~**Sales dashboard ("My Day")** — Open app, immediately know what to do. Follow-ups, stale leads, pipeline.~~
14. ~~**Quick-log from pipeline** — Log calls/notes without leaving pipeline view. Keeps flow state.~~
15. ~~**Email templates** — Reusable templates with merge fields. Consistent outreach.~~
16. ~~**Proposal view tracking** — Know when client views proposal. Call timing signal.~~
17. ~~**Lead duplicate detection** — Prevent split history. Data hygiene.~~
18. ~~**Deal velocity** — Find bottlenecks. Know where pipeline leaks.~~
19. ~~**Win probability** — Prioritize leads by closing likelihood.~~
20. ~~**Next best action** — Stage-aware suggestions for what to do next.~~
21. ~~**Revenue goal tracker** — $1M target visible every day. Progress bars.~~
22. ~~**Lost deal re-engagement** — Revive lost deals after 90 days. Free pipeline.~~

---

## 1. SCOPE — 100%

Define project scope, estimate effort, and create proposals.

| Feature | Status | Notes |
|---|---|---|
| Service catalog | Done | Full CRUD with list (filterable/sortable), create/edit form. Fields: name, category, description, base_price, pricing_unit (project/hourly/monthly/per_page/per_post), status (active/inactive), sort_order. IDR currency formatting. |
| Proposal builder | Done | Full proposal CRUD with inline line items editor. Pull from service catalog. Client/lead selectors. Live calculations (subtotal, discount, tax, total). IDR formatting. Public shareable URL (`/p/{token}`). Client can accept/reject directly. Auto-marks as viewed. PDF download via dompdf. Lead status auto-updates on accept (→ won) or reject (→ lost). |
| Proposal templates | Done | Full CRUD with index list and form page. Inline line items editor with service catalog integration. Discount (none/fixed/percentage), tax rate, terms, notes. Live total calculations. Backend (model, service, controller, routes) existed — frontend pages created: index with filterable/sortable table, form with items editor mirroring proposal form pattern. |
| Effort estimation | Done | Per-item `estimated_hours` field on proposal line items. Total estimated hours auto-computed. Carries through to proposal templates and project creation (populates project estimated_hours). Default cost rate pre-filled from agency average team hourly cost rate. |
| Proposal versioning | Done | `proposal_versions` table with JSON snapshots. Auto-versioned on every update when proposal status is not draft (captures state before changes). Version history panel on proposal form with expandable details (items, totals, effort data). Versioned by user with timestamps. Unique version numbers per proposal. Internal data (cost rates) excluded from public pages. |
| Proposal status tracking | Done | Draft → Sent → Viewed → Accepted → Rejected with timestamps. Mark as Sent action. Auto-viewed on public page open. Accept/Reject on public page. |
| Cost-of-delivery estimation | Done | Per-item `cost_rate` (internal hourly cost) on proposal line items. Auto-computes: total estimated cost (sum of hours × cost_rate), estimated margin (total - cost), margin percentage. Color-coded margin display (green ≥ 30%, orange ≥ 10%, red < 10%). Effort & Cost Estimation summary panel on proposal form. Default cost rate from agency avg team hourly_cost_rate. Internal data hidden from public proposal pages and PDFs. Also available on proposal templates. |

### What to develop first in SCOPE
1. ~~**Service catalog** — Foundation for proposals. Defines what the agency sells and at what price.~~
2. ~~**Proposal builder** — Core output of the scoping stage. Replace manual Google Docs/Canva proposals.~~
3. ~~**Proposal templates** — Speed up proposal creation. Most agencies send similar proposals repeatedly.~~
4. ~~**Effort estimation** — Connect scope to hours. Critical for accurate pricing and future project planning.~~
5. ~~**Proposal status tracking** — Know which proposals need follow-up. Connects to SELL.~~
6. ~~**Cost-of-delivery estimation** — Pre-sale profitability check. Prevents underpricing before the contract is signed.~~
7. ~~**Proposal versioning** — Audit trail for scope changes during negotiation.~~

---

## 2. SELL — 86% (6/7 MVP features done)

Close deals, sign contracts, and onboard new clients.

| Feature | Status | Notes |
|---|---|---|
| Client CRUD | Done | Full CRUD with list (filterable/sortable), create/edit form, status badges, bulk delete. Fields: code, type (individual/company), name, industry, email, phone, website, address, city, contact person, notes, status (active/inactive/archived), acquired_at |
| Contract/SOW generation | Done | `contracts` table with full CRUD. Auto-generate from accepted proposal (scope from summary, deliverables from line items, payment terms from proposal terms, total from proposal total). Token-based public URL (`/c/{token}`) for client viewing. Status flow: draft → sent → viewed → signed. Client signs with name on public page. PDF download via dompdf. Sidebar nav entry. "Create Contract" action on accepted proposals in proposal index. Linked to proposals and projects via FKs. |
| Pricing models | Done | Project types (fixed_price/hourly/retainer) drive billing behavior. Conditional project form fields per type. Retainer config (monthly amount, hours bank, overage rate). Rate resolution chain: ProjectMember → User → Project. Auto-generate invoices from time entries (grouped by user or task), milestones (with amounts), or retainer schedules. Preview-before-generate flow. Double-billing prevention via invoice_id FK on source records. Billable rate snapshots on time entries. Billable expense inclusion. |
| Client onboarding checklist | Done | Per-client configurable checklist on client edit page. `onboarding_items` table (client_id, name, is_completed, sort_order). Inline checklist UI with progress bar (completed/total with percentage), checkbox toggle with strikethrough, delete on hover, add via input + Enter key. OnboardingItemController with fetch/store/toggle/destroy endpoints. Follows exact same pattern as task subtasks/checklists. |
| E-signature integration | Not planned (MVP) | Deferred — simple name-based signing on contracts covers MVP needs. Full DocuSign/digital signature integration planned for post-MVP. |
| Retainer agreement management | Done | `retainer_periods` table for monthly period tracking. Per-period: hours_bank, hours_rollover, status (active/closed). Hours used auto-calculated from time entries within period date range. Rollover support: enabled/disabled per project, max rollover hours cap. Previous period unused hours automatically roll forward on new period creation. "Retainer" tab on project show page (retainer projects only) with config summary cards, period creation (by month), period table with utilization bars, close/delete actions. New project fields: retainer_rollover_enabled, retainer_max_rollover_hours. |
| Deal won/lost analytics | Done | New "Deal Analytics" view on lead index page (4th view toggle). Endpoint: `/backoffice/lead/deal-analytics`. Summary cards: win rate, avg deal size, total won value, avg time-to-close. Pipeline conversion funnel (inquiry → qualified → proposal_sent → negotiating → won) with horizontal bars. Won deals by source bar chart. Monthly won/lost trend bar chart (last 6 months). Recent lost deals table with company, source, value, notes. Time-to-close calculated from lead created_at to status_change activity with to=won. |

### What to develop first in SELL
1. ~~**Client CRUD** — Foundation for everything. Every project, invoice, and communication ties to a client.~~
2. ~~**Pricing models** — Define how the agency charges. Drives invoicing logic downstream in BILL.~~
3. ~~**Contract/SOW generation** — Formalize the deal. Auto-populate from accepted proposal.~~
4. ~~**Client onboarding checklist** — Standardize the handoff from sales to delivery. Prevents chaos.~~
5. ~~**Retainer agreement management** — Critical for agencies with ongoing clients. Track hour banks and renewals.~~
6. **E-signature integration** — Not planned for MVP. Simple name-based signing covers current needs.
7. ~~**Deal won/lost analytics** — Learn from sales patterns. Build after enough deals exist.~~

---

## 3. PLAN — 100%

Set up projects, allocate resources, and define timelines.

| Feature | Status | Notes |
|---|---|---|
| Project CRUD | Done | Full CRUD with list (filterable/sortable), create/edit form, client dropdown, status/priority badges. Fields: code, client, name, description, type (fixed_price/hourly/retainer), status (draft/active/on_hold/completed/cancelled), priority, budget, hourly rate, estimated hours, retainer monthly amount, retainer hours bank, dates. Conditional form fields by project type. Project members pivot table with role and rate override. Billing tab on project show page with summary cards and invoice generation. |
| Project from proposal | Done | "Create Project" action on accepted proposals in proposal index. Prefills project form with proposal data (title→name, summary→description, total→budget). Line items auto-map to milestones (title→name, line total→amount). Inline milestone editor on project form for review/edit before save. Duplicate prevention: warns if project already exists for proposal. `proposal_id` FK on projects table (nullable, nullOnDelete). "View Project" shortcut on proposals with linked projects. |
| Milestone/phase management | Done | Full CRUD nested under project (`/backoffice/project/{id}/milestone`). Fields: name, description, amount (IDR, nullable — billable when set), status (pending/in_progress/completed), sort_order, start_date, due_date. Billed badge when linked to invoice. Accessible via "Milestones" action on project list. Back-navigation to project list. |
| Team member management | Done | Full CRUD with roles (Spatie), hourly cost/billable rates, department, employment type, capacity hours. Team list with utilization column. Detail page with profile, projects tab, time log tab, utilization stats. |
| Resource allocation | Done | Assign team members to projects with planned hours per week. "Members" tab on project show page with add/remove/edit. Per-member role, hourly rate override, planned_hours_per_week. Actual vs planned utilization bars. Dialog-based CRUD. |
| Capacity/utilization view | Done | Cross-project resource page (`/backoffice/resource`). All active members with capacity, allocated (sum of planned hours from active projects), actual (from time entries), available hours. Period toggle (week/month). Summary cards (total members, overallocated count, avg utilization). Expandable rows with per-project breakdown. Status badges (Available/Near capacity/Overbooked). Sidebar navigation with permission gating (`resource.view`). |
| Project timeline | Done | "Timeline" tab on project show page. Custom CSS horizontal bar chart — each milestone rendered as a colored bar based on start_date/due_date. Status-coded colors (pending gray, in_progress blue, in_review purple, approved/completed green, revision_requested orange). Month markers on header. Red "Today" vertical line. Legend with date ranges and revision counts. Milestones without dates shown separately. No external dependencies — pure CSS/React. |
| Project templates | Done | Full CRUD (`/backoffice/project-template`). Tables: `project_templates` (name, description, type, estimated_hours) + `project_template_milestones` (name, description, sort_order). Index list page with type, estimated hours, milestone count columns. Form page with inline milestone items editor. Type selector (fixed_price/hourly/retainer). |
| Resource conflict detection | Done | Capacity check endpoint (`GET /backoffice/project/{id}/member/capacity-check/{userId}`). Returns user capacity, total allocated hours across active projects, available hours, and status (available/near_capacity/overbooked). Member form dialog shows inline warning banner (orange for near capacity, red for overbooked) with allocation details when selecting a user. Store endpoint returns capacity warning in response — displayed as toast notification after assignment. Threshold: overbooked = allocated > capacity, near_capacity = allocated > 80% capacity. |
| Project brief | Done | `project_briefs` table (1:1 with project). Fields: objectives, target_audience, brand_guidelines, reference_links, notes. "Brief" tab on project show page with structured form. Auto-save via POST (updateOrCreate). Each field has contextual placeholder text. Save button with dirty-state tracking. Empty state with guidance text. ProjectBriefController with fetch/save endpoints. |

### What to develop first in PLAN
1. ~~**Project CRUD** — Foundation. Everything in PRODUCE, DELIVER, and BILL hangs off projects.~~
2. ~~**Team member management** — Who's available and at what cost. Required for resource allocation and profitability.~~
3. ~~**Milestone/phase management** — Break projects into manageable chunks. Drives task structure in PRODUCE.~~
4. ~~**Resource allocation** — The core agency problem. Know who's working on what and how much capacity remains.~~
5. ~~**Capacity/utilization view** — Visualize allocation. Prevents burnout and identifies slack.~~
6. ~~**Project templates** — Speed up project setup for repeating service types.~~
~~7. **Project from proposal** — Seamless SCOPE → PLAN transition. Eliminates re-entry.~~
8. ~~**Project timeline** — Visual planning. Build after milestones and allocation are solid.~~
9. ~~**Resource conflict detection** — Safety net. Warn before overcommitting.~~
10. ~~**Project brief** — Structured client context. Keeps the team aligned.~~

---

## 4. PRODUCE — 100%

Execute work — manage tasks, track time, and collaborate.

| Feature | Status | Notes |
|---|---|---|
| Task management (kanban + list) | Done | Tasks under projects/milestones. Kanban board with drag-drop (To Do → In Progress → In Review → Done) + list view toggle. Task cards show name, assignees, priority, milestone, due date, tracked time. Create/edit via dialog. |
| Task assignments | Done | Multi-assignee per task via toggle chips in task form. Assignee avatars on kanban cards. Full names in list view. |
| Time tracking | Done | Start/stop timer per task + manual entry (hours/minutes/date/description). Time entries listed per task with delete. Standalone Timesheet page grouped by date with billable/non-billable summary. |
| Billable vs non-billable hours | Done | Toggle on each time entry. Summary totals on task time dialog and timesheet page. Billable flag stored per entry for downstream BILL integration. |
| Priority & due dates | Done | Priority levels (low/medium/high/urgent) with color-coded badges. Due date per task with calendar display on cards and list. Included in task create/edit form. |
| File/asset management | Done | `project_files` table (project_id, uploaded_by, name, original_name, path, mime_type, size, category). Categories: design/document/asset/general. "Files" tab on project show page with upload (multi-file), download, delete. Category selector. File type icons (image/video/audio/doc/generic). Size formatting. Uploader name and relative timestamps. Storage on local disk under `projects/{id}/files/`. Max 20MB per file. |
| Internal comments | Done | Per-task threaded comments with user avatars, edit/delete own comments, Ctrl+Enter to send. Accessible from task detail dialog. |
| Task templates | Done | `task_templates` + `task_template_items` tables. Full CRUD page (`/backoffice/task-template`) with dialog-based create/edit. Template items: name, priority, estimated_hours. "Apply" endpoint creates tasks in a project/milestone from template items. TaskTemplateController with store/update/destroy/apply. |
| Activity feed | Done | `project_activities` table (project_id, user_id, type, description, metadata JSON). "Activity" tab on project show page with timeline view. Type-coded icons and colors (task_created green, task_status blue, comment orange, file_uploaded cyan). Auto-logging wired into TaskController (task created, status changed). `ProjectActivity::log()` static helper. Relative timestamps. |
| Recurring tasks | Done | `recurring_task_schedules` table (project_id, milestone_id, name, description, priority, estimated_hours, frequency, next_run_at, last_generated_at, generated_count, is_active). Frequencies: daily/weekly/biweekly/monthly/quarterly. `GenerateRecurringTasks` artisan command (`tasks:generate-recurring`): finds due schedules, creates tasks, advances schedule, logs activity. Scheduled daily at 08:00. RecurringTaskController with fetch/store/update/destroy. |
| Subtasks/checklists | Done | Inline checklist per task — add items, toggle completion, delete. Progress bar on kanban cards and task detail. Percentage indicator. |
| Workload view | Done | Standalone page (`/backoffice/workload`) with sidebar navigation. Cross-project task load per team member. Summary cards (active members, total tasks, estimated hours). Per-member: task count, estimated hours, status breakdown (todo/in_progress/in_review badges), load percentage bar (green/orange/red). Expandable rows with per-project breakdown (project name, task count, hours). WorkloadController with index/fetch endpoints. |

### What to develop first in PRODUCE
1. ~~**Task management (kanban + list)** — Core daily workflow. Where the team lives every day.~~
2. ~~**Task assignments** — Who's doing what. Connects to resource allocation in PLAN.~~
3. ~~**Time tracking** — Non-negotiable for agencies. Every minute is either billable revenue or internal cost.~~
4. ~~**Billable vs non-billable hours** — Distinguish revenue-generating work from overhead. Feeds BILL and ANALYZE.~~
5. ~~**Priority & due dates** — Keep work organized and on schedule.~~
6. ~~**Internal comments** — Team collaboration without email/Slack context-switching.~~
7. ~~**File/asset management** — Central place for project files. Replaces scattered Google Drive folders.~~
8. ~~**Subtasks/checklists** — Granular progress tracking without over-complicating task structure.~~
9. ~~**Recurring tasks** — Essential for retainer clients. Automate repetitive work creation.~~
10. ~~**Task templates** — Speed up milestone setup. Build after patterns emerge.~~
11. ~~**Activity feed** — Project history at a glance. Useful for PM oversight.~~
12. ~~**Workload view** — Cross-project visibility. Build after allocation is mature.~~

---

## 5. DELIVER — 100%

Client review, approval, and final handoff.

| Feature | Status | Notes |
|---|---|---|
| Client portal | Done | Token-based access (`/portal/{token}`). Auto-generated 64-char portal_token per client. Dashboard with project cards showing progress bars (task completion %), recent invoices/proposals. Standalone portal layout with horizontal nav (Projects, Invoices, Proposals). Project detail page with milestones and task completion stats. Invoice listing with status badges and links to public invoice pages. Proposal listing with status badges and links to public proposal pages. Portal link management on client edit page (copy URL, regenerate token). No login required — consistent with existing `/p/{token}` and `/i/{token}` patterns. |
| Deliverable submissions | Done | Milestones serve as deliverables visible in the client portal. Each milestone shows name, description, status (pending/in_progress/completed), date range, and task completion progress (X of Y tasks done with progress bar). Clients can view all milestones per project in the portal project detail page. |
| Client feedback/comments | Done | Clients can leave feedback comments on milestones via the portal. `client_comments` table (milestone_id, client_id, body). Comment section per milestone with existing comments (name, relative timestamp) and textarea input. Ctrl+Enter to send. Comments attributed to client entity via portal token resolution. |
| Approval workflow | Done | Extended milestone statuses: pending → in_progress → in_review → approved / revision_requested. Backoffice: "Submit for Review" button on in_progress/revision_requested milestones. Portal: "Approve" (green) and "Request Revision" (orange) buttons on in_review milestones. Approve records approved_at timestamp + approved_by (client name). Revision requires reason (auto-creates feedback comment). Approved milestones show green badge with timestamp. Revision requested milestones show orange badge. Status validation: only in_review milestones can be approved/revised. New fields: approved_at, revision_requested_at, approved_by on milestones table. Milestone form dialog updated with all new statuses. |
| Revision tracking | Done | `revision_count` column on milestones (integer, default 0). Auto-incremented on each client revision request via portal. "Revision X" badge displayed on milestones in both portal and backoffice milestones tab. Tracks how many revision rounds each deliverable has gone through. |
| Handoff documentation | Done | `handoff_items` table (project_id, category, name, value, is_completed, sort_order). Categories: credential, asset, guide, general. Backoffice: "Handoff" tab on project show page with categorized checklist, progress bar, inline add/edit/toggle/delete. Portal: read-only categorized handoff items on project detail page (loads via JSON endpoint, hidden when empty). HandoffItemController with fetch/store/update/toggle/destroy JSON endpoints. |
| Deployment tracking | Done | `deployments` table (project_id, environment, url, status, deployed_at, notes) + `deployment_checklist_items` table (per-deployment go-live checklist). Environments: staging/production. Statuses: pending/deployed/verified/failed. Backoffice: "Deployment" tab on project show page with environment cards, status badges, URL links, inline go-live checklists (add/toggle/delete). Portal: read-only deployment status section with environment, status, URL, deploy date, and checklist progress. DeploymentController with full CRUD + nested checklist item management. |
| Project completion sign-off | Done | `signed_off_at` + `signed_off_by` fields on projects table. Portal: "Sign Off Project" button appears when all milestones are approved/completed and project not yet signed off. On sign-off: records timestamp + client name, sets project status to completed. Green badge with sign-off details shown after completion. Route: `POST /portal/{token}/project/{projectId}/sign-off`. |

### What to develop first in DELIVER
1. ~~**Client portal** — The agency differentiator. Clients see progress without chasing PMs via email.~~
2. ~~**Deliverable submissions** — Push work to client for review. Clear handoff point.~~
3. ~~**Client feedback/comments** — Structured feedback replaces messy email threads and scattered WhatsApp messages.~~
4. ~~**Approval workflow** — Formal "approved" status. Protects against scope creep and disputed invoices.~~
5. ~~**Revision tracking** — Track revision count. Alert when revisions exceed contracted rounds.~~
6. ~~**Project completion sign-off** — Clean project closure. Triggers final invoicing.~~
7. ~~**Handoff documentation** — Professional close. Ensures client has everything they need.~~
8. ~~**Deployment tracking** — Web-specific. Track go-live status for development projects.~~

---

## 6. BILL — 100%

Invoice clients, track payments, and manage project finances.

| Feature | Status | Notes |
|---|---|---|
| Invoice generation | Done | Full CRUD with inline line items editor. Create from accepted proposal (auto-fill). Auto-generate from billable time entries (hourly projects), milestones (fixed-price projects), or retainer schedules. Preview-before-generate with expense inclusion. Rate resolution (member → user → project). Double-billing prevention (invoice_id on source records, nullOnDelete for re-billing). Billable rate snapshots. Client/project selectors. Live calculations (subtotal, discount, PPN, total). Public URL (`/i/{token}`). Auto-marks as viewed. Bank payment details per invoice (defaults from Settings). PDF download via dompdf. |
| Invoice templates | Done | Agency-branded PDF with line items, tax calculation, bank payment details, professional layout |
| Payment tracking | Done | Mark as paid with date, method (bank_transfer/cash/other), reference. Cancel invoice. Overdue auto-detection (due_date < today). Status flow: draft → sent → viewed → paid/cancelled. |
| Retainer billing | Done | Generate retainer invoices from project billing tab. Monthly retainer amount + hours bank config on project. Overage calculation (hours used vs bank). Overage line item at project hourly rate. Time entries marked as billed. |
| Expense tracking | Done | Full CRUD with project/client linking. Categories: vendor, software, hosting, stock_asset, marketing, operational, other. Billable flag. Vendor name, payment method/reference tracking. |
| Payment reminders | Done | `PaymentReminderMail` Mailable with professional HTML email template (invoice details, bank info, "View Invoice" button). `SendPaymentReminders` artisan command (`invoices:send-reminders`): finds overdue invoices (status sent/viewed, due_date past), sends to client email, tracks `reminder_sent_at` on invoices table. 7-day cooldown between reminders per invoice. Scheduled daily at 09:00 via Laravel scheduler. |
| Tax calculation | Done | PPN tax rate configurable per invoice (default 11%). Auto-calculated in live totals and PDF. |
| Recurring invoices | Done | `recurring_invoice_schedules` table (project_id, client_id, frequency, title, description, amount, tax_rate, next_run_at, last_generated_at, generated_count, is_active). Frequencies: weekly/monthly/quarterly/yearly. "Recurring Invoices" section on project billing tab with CRUD (create/edit/delete schedules, toggle active/paused). `GenerateRecurringInvoices` artisan command (`invoices:generate-recurring`): finds due schedules, creates draft invoices with line items, advances next_run_at based on frequency. Scheduled daily at 08:00. Tracks generation count and last generated date. |
| Credit notes | Done | `credit_notes` table (code, invoice_id, client_id, reason, amount, status, issue_date, notes). Status flow: draft → issued → voided. Full index page (`/backoffice/credit-note`) with table view, dialog-based create/edit, issue/void/delete actions. Sidebar navigation entry with CreditCard icon. CreditNoteController with store/update/issue/void/destroy endpoints. Uses Spatie QueryBuilder for filtering/sorting. |
| Revenue recognition | Done | "Revenue Recognition" tab on Analytics page. Earned revenue = completed/approved milestone amounts + billable time (hours × billable_rate). Per-project breakdown: earned vs invoiced vs paid, uninvoiced gap, recognition percentage. Summary cards (total earned, invoiced, paid, gap, recognition rate). Color-coded gap column (orange = uninvoiced revenue, green = fully invoiced). Progress bars for recognition percentage. Sorted by largest gap first to highlight unbilled work. |

### What to develop first in BILL
1. ~~**Invoice generation** — Core function. Generate invoices from tracked work (hours or milestones).~~
2. ~~**Invoice templates** — Professional branded output. PDF download and email to client.~~
3. ~~**Payment tracking** — Know what's been paid. Track outstanding receivables.~~
4. ~~**Tax calculation** — Legal requirement. PPN calculation on invoices.~~
5. ~~**Retainer billing** — Auto-invoice retainer clients monthly with hour bank usage summary.~~
6. ~~**Payment reminders** — Automate collections. Reduce manual follow-up on overdue invoices.~~
7. ~~**Expense tracking** — Capture project costs. Required for accurate profitability in ANALYZE.~~
8. ~~**Recurring invoices** — Automation for retainer clients. Build after retainer billing is solid.~~
9. ~~**Credit notes** — Handle billing corrections professionally.~~
10. ~~**Revenue recognition** — Accounting accuracy. Build when financial reporting matures.~~

---

## 7. RETAIN — 100%

Maintain client relationships, drive repeat business, and grow accounts.

| Feature | Status | Notes |
|---|---|---|
| Client health score | Done | Auto-computed score (0-100) per client based on 4 weighted factors: on-time delivery (40% — completed projects where completed_at <= due_date), payment timeliness (30% — paid invoices where paid_at <= due_date), revision efficiency (20% — inverse of avg revision_count), engagement (10% — has projects + has comments). Displayed on client edit page with score breakdown + progress bars per factor. Color coded: green > 70, orange 40-70, red < 40. Computed on-the-fly, not stored. |
| Client satisfaction surveys | Done | `client_surveys` table (client_id, project_id, rating 1-5, feedback, responded_at). Auto-created when project is signed off via portal. Portal dashboard: pending surveys shown as interactive cards with 5-star rating hover/click + optional feedback textarea. After submission: thank you confirmation. Backoffice client form: survey responses list with average rating and recent feedback. |
| Contract renewal alerts | Done | `SendRenewalAlerts` artisan command (`alerts:contract-renewal`). Finds active/on_hold projects where due_date is 30, 14, or 7 days away. `RenewalAlertMail` with urgency-coded HTML email (red/orange/green badges for days remaining). Sent to project creator or first admin. `renewal_alerted_at` field on projects to avoid duplicate alerts (6-day cooldown). Scheduled daily at 09:00 via Laravel scheduler. |
| Client segmentation | Done | `revenue_tier` (small/medium/large/enterprise) and `engagement_level` (active/at_risk/churned) fields on clients table. Select inputs on client form. Filterable on client index page via Spatie QueryBuilder. Engagement level auto-updated to 'at_risk' by re-engagement command when client is inactive 90+ days. |
| Upsell/cross-sell tracking | Done | `upsell_opportunities` table (client_id, user_id, service_id, title, description, estimated_value, status). Status flow: identified → proposed → won / lost. Inline section on client edit page with add form, status dropdown per item, estimated value display, delete. Linked to service catalog. Per-user attribution. |
| Client communication log | Done | `client_communications` table (client_id, user_id, type, subject, description, contact_person, occurred_at). Types: email, call, meeting, note. Timeline section on client edit page with type icons, add form (type, subject, contact, date, description), scrollable list, delete per entry. Per-user attribution. |
| Referral tracking | Done | `referrals` table (referrer_client_id, referred_client_id, referred_lead_id, referred_name, status, reward_notes, notes, created_by). Status: pending → converted / lost. Inline section on client edit page with add form, status dropdown per referral, link to referred client/lead. |
| Re-engagement campaigns | Done | `SendReEngagementCampaigns` artisan command (`clients:send-re-engagement`). Identifies active clients with no project activity in 90+ days. `ReEngagementMail` with professional HTML email (inactivity days, portal link). `re_engagement_sent_at` field on clients with 30-day cooldown. Auto-updates engagement_level to 'at_risk'. Scheduled weekly (Monday 10:00) via Laravel scheduler. |
| Account review templates | Done | `account_review_templates` table (name, description, sections JSON array) + `account_reviews` table (client_id, template_id, user_id, period, content JSON, notes). Templates define section headings for structured QBRs. Per-client review section on client edit page: select template, fill sections, save. Expandable review history with section content. Template CRUD endpoints at `/backoffice/account-review-template`. |

### What to develop first in RETAIN
1. ~~**Client health score** — Early warning system. Spot at-risk clients before they leave.~~
2. ~~**Client satisfaction surveys** — Direct feedback. Auto-send post-project NPS to measure delivery quality.~~
3. ~~**Contract renewal alerts** — Never miss a renewal. Prevents accidental churn on retainer clients.~~
4. ~~**Client segmentation** — Group clients for targeted actions. Foundation for re-engagement campaigns.~~
5. ~~**Upsell/cross-sell tracking** — Grow existing accounts. Cheaper than acquiring new clients.~~
6. ~~**Client communication log** — Full relationship history. Any team member can pick up context.~~
7. ~~**Referral tracking** — Measure word-of-mouth. Reward clients who bring new business.~~
8. ~~**Re-engagement campaigns** — Win back dormant clients. Automated outreach based on inactivity.~~
9. ~~**Account review templates** — Structured QBRs. Professional retention touchpoint.~~

---

## 8. ANALYZE — 100%

Turn accumulated data into strategic insight across clients, projects, and team.

| Feature | Status | Notes |
|---|---|---|
| Project profitability | Done | Analytics page (`/backoffice/analytics`) — Project Profitability tab. Revenue (paid invoices) vs Cost (team hours x cost rate + expenses) per project. Summary cards (total revenue, total cost, total profit, avg margin %). Horizontal bar chart (top 10 projects by profit, Recharts). Full table with color-coded margins (green > 30%, orange 10-30%, red < 10%). Batch queries grouped by project_id to avoid N+1. |
| Team utilization rates | Done | Analytics page — Team Utilization tab. Period toggle (week/month/quarter). Per-member: capacity, total/billable/non-billable hours, utilization %, billable %. Agency-wide summary with 75% target benchmark. Stacked bar chart (billable green, non-billable gray, available light) with target reference line. Progress bars in table. |
| Client LTV | Done | Analytics page — Client LTV tab. Lifetime revenue per client from paid invoices. Summary cards: total LTV, avg LTV, avg project value, repeat rate. Top 10 clients bar chart. Full table with LTV, project count, avg project value, tenure (months), repeat badge. Revenue tier column. Sorted by LTV descending. |
| Revenue forecasting | Done | Analytics page — Forecast tab. 3-month revenue forecast combining: weighted pipeline (leads × stage probability weights: inquiry 10%, qualified 25%, proposal_sent 50%, negotiating 75%), contracted retainer revenue (active retainers × monthly × 3), scheduled unbilled milestones, recurring invoice schedules × 3. Summary cards for each component. Pipeline breakdown table by stage with raw vs weighted values. Historical win rate display. |
| Billable ratio analysis | Done | 4th tab on Analytics page (`/backoffice/analytics`). Agency-wide summary: billable ratio %, total/billable/non-billable hours, 75% target benchmark. Monthly trend chart (stacked area chart, last 6 months) showing billable vs non-billable hours. By-department breakdown table with progress bars. Uses existing TimeEntry.is_billable data. |
| Service profitability | Done | Analytics page — Service Profit tab. Revenue per service from paid invoice items. Estimated cost from accepted proposal items (estimated_hours × cost_rate). Per-service: revenue, est. cost, profit, margin %, proposal count, total hours. Revenue vs Cost bar chart. Summary cards: total revenue, cost, profit, avg margin. Sorted by revenue descending. |
| Budget vs actual | Done | Analytics page — Budget vs Actual tab. Per project with budget or estimated hours: budget amount vs actual cost, estimated hours vs actual hours, remaining, % used. Inline progress bars with color coding (green < 80%, orange 80-100%, red > 100%). Status badges (On Track/At Risk/Over Budget). Summary cards (on track/at risk/over budget counts). |
| Team performance metrics | Done | Analytics page — Team Perf. tab. Per team member: total tasks, completed tasks, completion rate, on-time delivery rate (completed by due date), hours logged, billable %. Summary cards: total tasks completed, hours logged, avg completion rate, avg on-time rate. Progress bars for rates. Task data from task_assignments join. |
| Client concentration risk | Done | Analytics page — Concentration tab. Revenue share per client with cumulative %. HHI (Herfindahl-Hirschman Index) calculation for market concentration. Risk levels: high (>30% share), medium (>15%), low. Summary cards: concentration level (High/Moderate/Low), top client share, top 3 share, high-risk count. Full table with revenue, share %, cumulative %, risk level. |
| Sales pipeline analytics | Done | Analytics page — Sales Pipeline tab. Conversion funnel with stage-by-stage reach counts and conversion-from-total %. Lead source ROI table: total leads, won, conversion rate, won value, avg deal size per source. Summary cards: total leads, win rate, avg deal cycle (days), pipeline value. Funnel visualization with horizontal bars. |

### What to develop in ANALYZE
1. ~~**Project profitability** — The #1 metric for agencies. Know which projects make money and which burn it.~~
2. ~~**Team utilization rates** — Utilization drives agency economics. Industry benchmark: 65-80% billable.~~
3. ~~**Budget vs actual** — Catch overruns before they kill margins. Feeds back into SCOPE for better estimation.~~
4. ~~**Billable ratio analysis** — Agency-wide health check. Low billable ratio = too much overhead or poor scoping.~~
5. ~~**Client LTV** — Know your best clients. Informs RETAIN priorities and ACQUIRE targeting.~~
6. ~~**Revenue forecasting** — Predict cash flow. Combines pipeline, retainers, and milestone schedules.~~
7. ~~**Service profitability** — Which offerings to double down on, which to reprice or drop.~~
8. ~~**Team performance metrics** — Individual contributor insights. Use carefully — context matters.~~
9. ~~**Client concentration risk** — Strategic risk visibility. Diversification alert.~~
10. ~~**Sales pipeline analytics** — Optimize the top of the funnel. Measure lead source effectiveness.~~

---

## Priority Matrix

Features ranked by **impact vs effort** for MVP development.

| Priority | Feature | Stage | Impact | Effort |
|---|---|---|---|---|
| ~~1~~ | ~~Client CRUD~~ | ~~SELL~~ | ~~Done~~ | |
| ~~2~~ | ~~Project CRUD~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~19~~ | ~~Service catalog~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~31~~ | ~~Lead/prospect database~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~3~~ | ~~Team member management~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~4~~ | ~~Task management (kanban + list)~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~5~~ | ~~Task assignments~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~6~~ | ~~Time tracking~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~7~~ | ~~Billable vs non-billable hours~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~8~~ | ~~Milestone/phase management~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~9~~ | ~~Invoice generation~~ | ~~BILL~~ | ~~Done~~ | |
| ~~10~~ | ~~Invoice templates (PDF)~~ | ~~BILL~~ | ~~Done~~ | |
| ~~11~~ | ~~Payment tracking~~ | ~~BILL~~ | ~~Done~~ | |
| ~~12~~ | ~~Resource allocation~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~13~~ | ~~Capacity/utilization view~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~14~~ | ~~Client portal~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~15~~ | ~~Approval workflow~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~16~~ | ~~Priority & due dates~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~17~~ | ~~Internal comments~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~18~~ | ~~Pricing models~~ | ~~SELL~~ | ~~Done~~ | |
| ~~19~~ | ~~Service catalog~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~20~~ | ~~Proposal builder~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~21~~ | ~~Tax calculation (PPN)~~ | ~~BILL~~ | ~~Done~~ | |
| ~~22~~ | ~~Project profitability~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~23~~ | ~~Team utilization rates~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~24~~ | ~~File/asset management~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~25~~ | ~~Client feedback/comments~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~26~~ | ~~Retainer billing~~ | ~~BILL~~ | ~~Done~~ | |
| ~~27~~ | ~~Payment reminders~~ | ~~BILL~~ | ~~Done~~ | |
| ~~28~~ | ~~Expense tracking~~ | ~~BILL~~ | ~~Done~~ | |
| ~~29~~ | ~~Client health score~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~30~~ | ~~Client satisfaction surveys~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~31~~ | ~~Lead/prospect database~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~32~~ | ~~Lead pipeline stages~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~33~~ | ~~Proposal templates~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~34~~ | ~~Project templates~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~35~~ | ~~Contract/SOW generation~~ | ~~SELL~~ | ~~Done~~ | |
| ~~36~~ | ~~Client onboarding checklist~~ | ~~SELL~~ | ~~Done~~ | |
| ~~37~~ | ~~Budget vs actual~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~38~~ | ~~Deliverable submissions~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~39~~ | ~~Revision tracking~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~40~~ | ~~Recurring tasks~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~41~~ | ~~Subtasks/checklists~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~42~~ | ~~Task templates~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~43~~ | ~~Activity feed~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~44~~ | ~~Workload view~~ | ~~PRODUCE~~ | ~~Done~~ | |
| ~~45~~ | ~~Contract renewal alerts~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~46~~ | ~~Client segmentation~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~47~~ | ~~Referral tracking~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~48~~ | ~~Client LTV~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~49~~ | ~~Revenue forecasting~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~50~~ | ~~Service profitability~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~51~~ | ~~Effort estimation~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~52~~ | ~~Proposal versioning~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~53~~ | ~~Proposal status tracking~~ | ~~SCOPE~~ | ~~Done~~ | |
| ~~54~~ | ~~Cost-of-delivery estimation~~ | ~~SCOPE~~ | ~~Done~~ | |
| 55 | E-signature integration | SELL | Not planned (MVP) | |
| ~~56~~ | ~~Retainer agreement management~~ | ~~SELL~~ | ~~Done~~ | |
| ~~57~~ | ~~Deal won/lost analytics~~ | ~~SELL~~ | ~~Done~~ | |
| ~~58~~ | ~~Project timeline (Gantt)~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~59~~ | ~~Resource conflict detection~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~60~~ | ~~Project brief~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~61~~ | ~~Project from proposal~~ | ~~PLAN~~ | ~~Done~~ | |
| ~~62~~ | ~~Handoff documentation~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~63~~ | ~~Deployment tracking~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~64~~ | ~~Project completion sign-off~~ | ~~DELIVER~~ | ~~Done~~ | |
| ~~65~~ | ~~Recurring invoices~~ | ~~BILL~~ | ~~Done~~ | |
| ~~66~~ | ~~Credit notes~~ | ~~BILL~~ | ~~Done~~ | |
| ~~67~~ | ~~Revenue recognition~~ | ~~BILL~~ | ~~Done~~ | |
| ~~68~~ | ~~Upsell/cross-sell tracking~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~69~~ | ~~Client communication log~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~70~~ | ~~Re-engagement campaigns~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~71~~ | ~~Account review templates~~ | ~~RETAIN~~ | ~~Done~~ | |
| ~~72~~ | ~~Inbound inquiry form~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~73~~ | ~~Lead source tracking~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~74~~ | ~~Activity log per lead~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~75~~ | ~~Lead scoring~~ | ~~ACQUIRE~~ | ~~Done~~ | |
| ~~76~~ | ~~Billable ratio analysis~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~77~~ | ~~Team performance metrics~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~78~~ | ~~Client concentration risk~~ | ~~ANALYZE~~ | ~~Done~~ | |
| ~~79~~ | ~~Sales pipeline analytics~~ | ~~ANALYZE~~ | ~~Done~~ | |

---

## MVP Roadmap (Suggested Phases)

### Phase 1 — Foundation (COMPLETE)
**Goal:** Manage clients, projects, tasks, and time. The minimum to run an agency.

| Stage | Features | Status |
|---|---|---|
| SELL | Client CRUD | Done |
| PLAN | Project CRUD, Team member management, Milestone/phase management | Done (all) |
| PRODUCE | Task management (kanban + list), Task assignments, Time tracking, Billable vs non-billable, Priority & due dates | Done |

### Phase 2 — Revenue (COMPLETE)
**Goal:** Turn tracked work into invoices. Get paid.

| Stage | Features | Status |
|---|---|---|
| BILL | Invoice generation, Invoice templates, Payment tracking, Tax calculation, Retainer billing | Done (all) |
| SELL | Pricing models | Done |
| PLAN | Resource allocation, Capacity/utilization view | Done (both) |
| PRODUCE | Priority & due dates, Internal comments | Done (both) |

### Phase 3 — Client Experience (COMPLETE)
**Goal:** Give clients visibility. Reduce email chaos.

| Stage | Features | Status |
|---|---|---|
| DELIVER | Client portal, Deliverable submissions, Client feedback/comments, Approval workflow | Done (all) |
| SELL | Client onboarding checklist | Done |

### Phase 4 — Growth Engine
**Goal:** Win more deals, retain more clients, understand profitability.

| Stage | Features |
|---|---|
| SCOPE | Service catalog, Proposal builder, Proposal templates |
| ACQUIRE | Lead/prospect database, Lead pipeline stages, Lead source tracking, Activity log per lead, Lead scoring |
| RETAIN | Client health score, Client satisfaction surveys, Contract renewal alerts |
| ANALYZE | Project profitability, Team utilization rates, Budget vs actual |

---

## Overall Progress

| Stage | Progress | Feature Count | Done | Remaining |
|---|---|---|---|---|
| ACQUIRE | 100% | 6 | 6 | 0 |
| SCOPE | 100% | 7 | 7 | 0 |
| SELL | 86% | 7 | 6 | 1 (E-signature — not planned for MVP) |
| PLAN | 100% | 10 | 10 | 0 |
| PRODUCE | 100% | 12 | 12 | 0 |
| DELIVER | 100% | 8 | 8 | 0 |
| BILL | 100% | 10 | 10 | 0 |
| RETAIN | 100% | 9 | 9 | 0 |
| ANALYZE | 100% | 10 | 10 | 0 |
| **TOTAL** | **~99%** | **79** | **78** | **1** (E-signature — deferred post-MVP) |
