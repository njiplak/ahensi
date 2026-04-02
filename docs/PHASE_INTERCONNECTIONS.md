# Phase Interconnections — How Everything Connects

## The Full Entity Lifecycle

A single business flow touches all 9 value chain stages across all 4 phases:

```
Phase 4          Phase 4         Phase 1         Phase 1          Phase 1
ACQUIRE          SCOPE           SELL            PLAN             PRODUCE
┌─────────┐     ┌──────────┐    ┌──────────┐    ┌──────────┐    ┌──────────────┐
│  Lead    │────▶│ Proposal │───▶│  Client  │───▶│ Project  │───▶│ Tasks        │
│          │     │          │    │          │    │ Members  │    │ Assignments  │
│          │     │ Services │    │          │    │Milestones│    │ Time Entries │
└─────────┘     └──────────┘    └──────────┘    └──────────┘    └──────────────┘
  "Who's                          ▲    │              │                │
  interested?"   "What & how      │    │              │                │
                  much?"          │    │              │                ▼
                                  │    │         Phase 3          Phase 2
                                  │    │         DELIVER          BILL
                                  │    │        ┌──────────┐    ┌──────────────┐
                                  │    │        │Deliverable│───▶│ Invoice      │
                                  │    │        │ Approval  │    │ Payment      │
                                  │    │        │ Feedback  │    │ Expenses     │
                                  │    │        └──────────┘    └──────────────┘
                                  │    │              │                │
                                  │    ▼              ▼                ▼
                              Phase 4            Phase 4          Phase 4
                              RETAIN             RETAIN           ANALYZE
                             ┌──────────┐       ┌──────────┐    ┌──────────────┐
                             │ Health   │       │  NPS /   │    │Profitability │
                             │ Upsell   │       │ Surveys  │    │ Utilization  │
                             │ Renewal  │       │          │    │ LTV / Revenue│
                             └──────────┘       └──────────┘    └──────────────┘
```

---

## Phase-to-Phase Data Flow

### Phase 1 (Foundation) → Phase 2 (Revenue)

Phase 1 produces the raw data. Phase 2 turns it into money.

```
PHASE 1                                    PHASE 2
───────────────────────────────────────    ─────────────────────────────────

time_entries (billable=true)          ──▶  Invoice line items
  └─ duration_minutes × hourly_rate        "12.5 hrs × Rp 500K = Rp 6.25M"

projects.type                         ──▶  Invoice generation logic
  ├─ hourly    → invoice from time_entries
  ├─ fixed     → invoice from milestones
  └─ retainer  → invoice from monthly period + hour bank usage

projects.budget_amount                ──▶  Budget vs Actual tracking
projects.estimated_hours              ──▶  "80hrs estimated, 94hrs actual = 18% overrun"

milestones (completed)                ──▶  Milestone-based invoicing (fixed-price)
                                           "Design phase complete → invoice 30%"

users.hourly_cost_rate                ──▶  Project cost calculation (expense side)
  └─ Σ(time_entries.duration × user.cost)  "Internal cost = Rp 3.2M"

project_members.hourly_rate           ──▶  Rate resolution for billing
  └─ priority: member rate > project rate > user default rate

resource_allocation (Phase 2 PLAN)    ◀──  users.weekly_capacity_hours (Phase 1)
  └─ "40hrs capacity, 32hrs allocated = 80% utilized"
```

**Design decisions in Phase 1 that matter for Phase 2:**

| Phase 1 Decision | Why Phase 2 Needs It |
|---|---|
| `time_entries.hourly_rate` stores a **snapshot** | Rates change over time, but invoices need the rate at time-of-work, not current rate |
| `time_entries.is_billable` flag | BILL filters on this — only billable entries become invoice line items |
| `projects.type` enum (hourly/fixed/retainer) | Completely different invoicing logic per type |
| `milestones` with `completed_at` | Fixed-price projects invoice on milestone completion, not hours |
| `users.hourly_cost_rate` vs `default_billable_rate` | Cost rate = what agency pays (internal). Billable rate = what client pays. Difference = margin |

---

### Phase 1 (Foundation) → Phase 3 (Client Experience)

Phase 1 holds the data. Phase 3 exposes a filtered, client-safe view of it.

```
PHASE 1                                    PHASE 3
───────────────────────────────────────    ─────────────────────────────────

clients                               ──▶  Client portal authentication
  └─ email, contact_person                  Client logs in → sees only their data

projects (client_id = X)              ──▶  Client sees: project status, progress %
  └─ filtered to client's projects only     NOT: budget, cost rates, internal notes

milestones                            ──▶  Client sees: phase progress
  └─ name, status, due_date                 "Design: ✅ Done | Development: 🔄 In Progress"

tasks                                 ──▶  Deliverable submissions
  └─ tasks marked "ready for review"        PM pushes deliverable → client reviews
  └─ task.status extended or separate       Approval adds: approved / revision_requested
     deliverables table

task_assignees                         ──▶  Client sees who's working (optional)
  └─ names only, no rates                   "Designer: Andi, Developer: Budi"
```

**Design decisions in Phase 1 that matter for Phase 3:**

| Phase 1 Decision | Why Phase 3 Needs It |
|---|---|
| `clients` table is separate from `users` | Phase 3 adds client auth — either extend clients with login credentials, or create a `client_users` table linked to `clients`. Keep this separate from team `users` table |
| `tasks.status` enum | Phase 3 may add `in_review` / `approved` / `revision_requested` statuses, OR create a separate `deliverables` table. The `in_review` status already exists in Phase 1 — good foresight |
| `projects.description` and internal notes | Client portal must NEVER expose internal notes, cost rates, or profitability data. Phase 1 should keep "client-safe" and "internal-only" fields clearly separated |
| `milestones` as project phases | These become the client's progress view. Keep milestone names client-friendly |

---

### Phase 1 (Foundation) → Phase 4 (Growth Engine)

Phase 1 accumulates history. Phase 4 mines it for insights.

```
PHASE 1                                    PHASE 4
───────────────────────────────────────    ─────────────────────────────────

clients                               ──▶  RETAIN: Client health score
  └─ all projects, invoices, feedback       auto-computed from: on-time %, payment
     history per client                     timeliness, feedback sentiment, recency

clients                               ──▶  ANALYZE: Client LTV
  └─ Σ(project revenue) over lifetime       "Client X: Rp 150M over 8 projects, 2 years"

clients                               ──▶  ACQUIRE: Lead → Client conversion
  └─ lead_id (future FK)                    Lead "won" → becomes a Client record

projects                              ──▶  ANALYZE: Project profitability
  └─ revenue (budget or invoiced)           Revenue − Cost = Margin per project
  └─ cost (Σ time × cost_rate + expenses)   "PRJ-0012: Revenue Rp 25M, Cost Rp 18M, Margin 28%"

projects                              ──▶  ANALYZE: Service profitability
  └─ by project type or service category    "Web dev: 35% margin, Branding: 52% margin"

time_entries                          ──▶  ANALYZE: Team utilization
  └─ billable hours / capacity hours        "Andi: 78% utilized (target: 75%)"

time_entries                          ──▶  ANALYZE: Billable ratio
  └─ billable hrs / total hrs               "Agency-wide: 68% billable (target: 70%)"

users (team members)                  ──▶  ANALYZE: Team performance
  └─ tasks completed, hours logged          Per-member productivity metrics

projects + milestones                 ──▶  SCOPE: Effort estimation (future)
  └─ historical estimated vs actual         "Website projects avg 15% over estimate"
     hours per project type                 Feeds better future proposals
```

**Design decisions in Phase 1 that matter for Phase 4:**

| Phase 1 Decision | Why Phase 4 Needs It |
|---|---|
| `clients.id` as stable reference | Everything in RETAIN and ANALYZE aggregates per client. LTV, health score, segmentation all key on client_id |
| `projects` tracks both `estimated_hours` and actual (from time_entries) | ANALYZE compares estimate vs actual. SCOPE uses this to improve future estimates |
| `time_entries` separates `billable` from `non-billable` | Utilization and billable ratio are the top agency health metrics |
| `users.hourly_cost_rate` exists from day one | Even before Phase 4, this data accumulates — so profitability analysis has history from the start |
| `clients` may need a `lead_id` FK later | When ACQUIRE is built, won leads convert to clients. Consider a nullable `source` or `lead_id` field early |

---

### Phase 2 (Revenue) → Phase 3 (Client Experience)

```
PHASE 2                                    PHASE 3
───────────────────────────────────────    ─────────────────────────────────

invoices                              ──▶  Client portal: Invoice tab
  └─ client sees their invoices             Status, amount, due date, PDF download
  └─ filtered by client_id                  "Invoice #INV-0023: Rp 12M — Paid ✅"

payment_status                        ──▶  Client sees outstanding balance
  └─ unpaid/partial/overdue                 "You have 1 outstanding invoice: Rp 8M"

retainer hour bank                    ──▶  Client sees usage
  └─ hours used / hours available           "March: 28/40 hours used (70%)"
```

---

### Phase 2 (Revenue) → Phase 4 (Growth Engine)

```
PHASE 2                                    PHASE 4
───────────────────────────────────────    ─────────────────────────────────

invoices (revenue)                    ──▶  ANALYZE: Revenue per client, per project
  └─ Σ(invoiced amount) per client          Client LTV, revenue trends

invoices (payment timeliness)         ──▶  RETAIN: Client health score input
  └─ avg days to pay                        Late payers = lower health score

expenses                              ──▶  ANALYZE: True project profitability
  └─ project costs beyond team time         Revenue − (labor cost + expenses) = margin

resource allocation + utilization     ──▶  ANALYZE: Capacity planning
  └─ utilized % over time                   Hiring decisions, workload trends

retainer billing history              ──▶  RETAIN: Contract renewal context
  └─ usage patterns                         "Client uses avg 32/40 hrs — suggest downgrade?"
```

---

### Phase 3 (Client Experience) → Phase 4 (Growth Engine)

```
PHASE 3                                    PHASE 4
───────────────────────────────────────    ─────────────────────────────────

approval_history                      ──▶  ANALYZE: On-time delivery rate
  └─ approved_at vs due_date                "85% deliverables approved before deadline"

revision_count                        ──▶  ANALYZE: Scope creep indicator
  └─ avg revisions per deliverable          "Branding projects avg 3.2 revisions"

client_feedback (post-project)        ──▶  RETAIN: NPS/CSAT per client
  └─ rating, comments                       Input to client health score

project_completion_signoff            ──▶  RETAIN: Triggers satisfaction survey
  └─ project closed                         Auto-send NPS 3 days after sign-off

client_portal_activity                ──▶  RETAIN: Engagement signal
  └─ last login, comments made              Inactive portal = potential churn risk
```

---

## Cross-Phase Entity Relationships (ERD Summary)

```
                    ┌──────────────────────────────────────────────────────┐
                    │                    PHASE 4                           │
                    │  ┌────────┐    ┌────────────┐    ┌───────────────┐  │
                    │  │ Leads  │    │ Proposals  │    │  Analytics    │  │
                    │  │(ACQUIRE)│    │  (SCOPE)   │    │  (ANALYZE)   │  │
                    │  └───┬────┘    └─────┬──────┘    └───────────────┘  │
                    │      │ converts      │ accepted          ▲          │
                    └──────┼───────────────┼───────────────────┼──────────┘
                           ▼               ▼                   │
    ┌─────────────────────────────────────────────────────────────────────┐
    │                         PHASE 1                                     │
    │                                                                     │
    │  ┌──────────┐    ┌──────────┐    ┌────────────┐    ┌────────────┐  │
    │  │  Client   │◀──│  Project  │──▶│ Milestones │──▶│   Tasks    │  │
    │  │  (SELL)   │    │  (PLAN)  │    │   (PLAN)   │    │ (PRODUCE) │  │
    │  └──────────┘    └────┬─────┘    └────────────┘    └─────┬─────┘  │
    │                       │                                    │        │
    │                  ┌────┴─────┐                        ┌────┴─────┐  │
    │                  │ Project  │                        │  Task    │  │
    │                  │ Members  │                        │Assignees │  │
    │                  └────┬─────┘                        └──────────┘  │
    │                       │                                    │        │
    │                  ┌────┴────────────────────────────────────┘        │
    │                  │           Users (Team)                           │
    │                  │           (PLAN)                                 │
    │                  └─────────────────┬───────────────────────┐        │
    │                                    │                       │        │
    │                              ┌─────┴──────┐               │        │
    │                              │Time Entries │               │        │
    │                              │ (PRODUCE)   │               │        │
    │                              └──────┬──────┘               │        │
    └─────────────────────────────────────┼──────────────────────┼────────┘
                                          │                      │
              ┌───────────────────────────┼──────────────────────┼────────┐
              │            PHASE 2        │                      │        │
              │                           ▼                      │        │
              │  ┌─────────────┐    ┌──────────┐    ┌──────────┐│        │
              │  │  Resource   │◀───│ Invoices │    │ Expenses ││        │
              │  │ Allocation  │    │  (BILL)  │    │  (BILL)  ││        │
              │  │   (PLAN)    │    └─────┬────┘    └──────────┘│        │
              │  └─────────────┘          │                      │        │
              └───────────────────────────┼──────────────────────┼────────┘
                                          │                      │
              ┌───────────────────────────┼──────────────────────┼────────┐
              │            PHASE 3        │                      │        │
              │                           ▼                      ▼        │
              │  ┌─────────────┐    ┌──────────┐    ┌──────────────────┐ │
              │  │   Client    │    │  Client  │    │  Deliverables   │ │
              │  │   Portal    │    │  Invoices│    │  Approvals      │ │
              │  │  (DELIVER)  │    │  (DELIVER)│    │  (DELIVER)      │ │
              │  └─────────────┘    └──────────┘    └────────┬─────────┘ │
              └──────────────────────────────────────────────┼───────────┘
                                                             │
              ┌──────────────────────────────────────────────┼───────────┐
              │            PHASE 4                           ▼           │
              │  ┌─────────────┐    ┌──────────┐    ┌──────────────────┐│
              │  │   Client    │    │ Contract │    │   Satisfaction   ││
              │  │   Health    │    │ Renewal  │    │   Surveys (NPS)  ││
              │  │  (RETAIN)   │    │ (RETAIN) │    │    (RETAIN)      ││
              │  └─────────────┘    └──────────┘    └──────────────────┘│
              └─────────────────────────────────────────────────────────┘
```

---

## Phase 1 "Future-Proof" Checklist

Things to bake into Phase 1 that cost nothing now but save major refactoring later:

| # | Decision | Costs Now | Saves Later |
|---|---|---|---|
| 1 | Keep `time_entries.hourly_rate` as snapshot | One extra column | Phase 2: invoices use historical rate, not current |
| 2 | Keep `users.hourly_cost_rate` separate from `default_billable_rate` | Two columns instead of one | Phase 2+4: profitability = revenue (billable rate) − cost (cost rate) |
| 3 | `projects.type` enum includes `retainer` | One enum value | Phase 2: retainer billing logic, hour banks |
| 4 | `tasks.status` includes `in_review` | Already planned | Phase 3: maps directly to "pending client approval" |
| 5 | `clients` table has `email` field | Already planned | Phase 3: client portal auth uses this email |
| 6 | Add nullable `source` column to `clients` | One nullable column | Phase 4: track where client came from (referral, organic, lead pipeline) |
| 7 | `time_entries.is_billable` as explicit flag | One boolean | Phase 2+4: billable ratio, invoice filtering, utilization |
| 8 | `projects.estimated_hours` alongside actual | One column | Phase 4: estimate accuracy analysis feeds better scoping |
| 9 | `milestones.completed_at` timestamp | Already planned | Phase 2: triggers milestone-based invoicing |
| 10 | Soft deletes on clients, projects, tasks | Already planned | Phase 4: historical data preserved for LTV, analytics |

---

## Data Flow Summary Per Phase

### What Phase 1 PRODUCES (for later phases)

| Data | Consumed By | How |
|---|---|---|
| Billable time entries | Phase 2 BILL | → Invoice line items |
| Project budgets & estimates | Phase 2 BILL | → Budget tracking, milestone invoicing |
| Team cost rates | Phase 2 BILL, Phase 4 ANALYZE | → Cost side of profitability |
| Client records | Phase 3 DELIVER | → Client portal identity |
| Task statuses | Phase 3 DELIVER | → Deliverable review workflow |
| Project + milestone progress | Phase 3 DELIVER | → Client-visible progress |
| All accumulated data | Phase 4 ANALYZE | → Profitability, utilization, LTV |
| Client history | Phase 4 RETAIN | → Health scoring, segmentation |

### What Phase 2 PRODUCES (for later phases)

| Data | Consumed By | How |
|---|---|---|
| Invoices | Phase 3 DELIVER | → Client sees invoices in portal |
| Payment history | Phase 4 RETAIN | → Payment timeliness → health score |
| Revenue data | Phase 4 ANALYZE | → Profitability, revenue forecasting |
| Expense data | Phase 4 ANALYZE | → True cost per project |
| Utilization data | Phase 4 ANALYZE | → Capacity trends, hiring decisions |

### What Phase 3 PRODUCES (for later phases)

| Data | Consumed By | How |
|---|---|---|
| Approval history | Phase 4 ANALYZE | → On-time delivery rate |
| Revision counts | Phase 4 ANALYZE | → Scope creep metrics |
| Client feedback | Phase 4 RETAIN | → NPS/CSAT → health score |
| Portal activity | Phase 4 RETAIN | → Engagement signal |

### What Phase 4 PRODUCES (feeds back)

| Data | Feeds Back To | How |
|---|---|---|
| Won leads | Phase 1 SELL | → New client records |
| Accepted proposals | Phase 1 PLAN | → Auto-create project + milestones |
| Estimation insights | Phase 4 SCOPE | → Better proposals from historical data |
| Client health alerts | Phase 2 BILL, Phase 3 DELIVER | → Prioritize at-risk clients |
| Utilization insights | Phase 1 PLAN | → Better resource allocation |

---

## The Feedback Loops

Phase 4 is where data flows **back** to earlier stages, creating continuous improvement:

```
Loop 1: ESTIMATION ACCURACY
  SCOPE (estimate hours) → PRODUCE (actual hours) → ANALYZE (compare) → SCOPE (improve estimates)

Loop 2: CLIENT RETENTION
  SELL (acquire client) → DELIVER (serve) → RETAIN (measure satisfaction) → SELL (renew/upsell)

Loop 3: PRICING OPTIMIZATION
  SCOPE (set price) → BILL (invoice) → ANALYZE (profitability) → SCOPE (adjust pricing)

Loop 4: RESOURCE PLANNING
  PLAN (allocate team) → PRODUCE (track time) → ANALYZE (utilization) → PLAN (rebalance)

Loop 5: ACQUISITION EFFICIENCY
  ACQUIRE (spend to get leads) → SELL (close deals) → ANALYZE (LTV per source) → ACQUIRE (focus spend)
```

---

## Phase Dependency Graph

```
Phase 1 ──────────▶ Phase 2 ──────────▶ Phase 3
  │ Foundation          │ Revenue            │ Client Experience
  │                     │                    │
  │                     │                    │
  └─────────────────────┴────────────────────┴──────▶ Phase 4
                                                       Growth Engine
                                                       (reads from all,
                                                        feeds back to all)
```

- **Phase 2** requires Phase 1 (can't invoice without time entries and projects)
- **Phase 3** requires Phase 1 + Phase 2 (client portal shows projects AND invoices)
- **Phase 4** requires Phase 1 + 2 + 3 (analytics need the full picture)
- **Phase 4 feeds back** to all phases (insights improve every stage)
