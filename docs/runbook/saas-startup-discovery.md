# SaaS Startup Discovery Runbook

This is the operational playbook for evaluating SaaS opportunities using the Discovery module. It covers the full lifecycle from when an idea lands on your desk — whether from a client call, a referral, or an internal brainstorm — through structured evaluation, AI-assisted validation, and pipeline conversion.

---

## Quick Reference: What Needs Manual Input

| Step | Manual? | What You Enter |
|------|---------|----------------|
| Create discovery plan | Yes | Code, name, description, linked lead (optional) |
| Fill in sections | Yes | Section-specific fields after client calls/research |
| Save section draft | Yes | Click "Save Draft" |
| Mark section complete | Yes | Click "Mark Complete" when confident in the content |
| Request AI review (per section) | Yes | Click "AI Review" on a section |
| Request overall AI score | Yes | Click "Score This Idea" |
| Convert to lead | Yes | Click "Convert to Lead" when decision = Go |
| Status advancement | No | Auto-advances based on completed sections |
| Section scaffolding | No | All 15 sections created automatically on plan creation |
| Progress tracking | No | Auto-calculated from section completion |

---

## How It Fits in the Pipeline

```
[Opportunity arrives]
        │
        ▼
 SaaS Startup Discovery ◄── This module
   (15-section workbook)
        │
        ▼ Decision = "Go"
        │
  Convert to Lead ──► Lead ──► Proposal ──► Contract ──► Project ──► Invoice
```

The Discovery module sits BEFORE the sales pipeline. It's the qualification gate that prevents the agency from committing engineering time to ideas that haven't been pressure-tested.

---

## The 15 Sections

### Phase 1: Discovery (Sections 1-6)

These sections establish whether the idea is worth exploring further. Fill them in during and after initial client conversations.

| # | Section | Purpose | When to Fill |
|---|---------|---------|-------------|
| 1 | **Idea** | What is this? Name it, describe it, explain why it's interesting | First conversation or brainstorm |
| 2 | **Problem** | What real problem does this solve? For whom? How often? | First or second call — ask "what's painful?" |
| 3 | **Target Audience** | Who exactly is this for? Which industry? Which role? | Second call — get specific about users |
| 4 | **Current Solutions** | What are people using today? Competitors? Gaps? | Research + client input |
| 5 | **Value Proposition** | Why would someone switch? What's the real differentiator? | After understanding the landscape |
| 6 | **Validation** | How do we prove the problem is real before building? | Before committing any resources |

### Phase 2: Market Test (Sections 7-9)

These sections track real market signals. Fill them in after running tests.

| # | Section | Purpose | When to Fill |
|---|---------|---------|-------------|
| 7 | **Landing Page Offer** | What's the first public message? Headline, CTA, offer | Before launching any test page |
| 8 | **Market Response** | What happened? Traffic, signups, replies, feedback | After running the test |
| 9 | **Early Users** | Who showed interest? Who will pilot? What do they want? | After collecting responses |

### Phase 3: Build & Scale (Sections 10-15)

These sections plan the actual product. Fill them in only after validation confirms demand.

| # | Section | Purpose | When to Fill |
|---|---------|---------|-------------|
| 10 | **MVP Scope** | What's the smallest version worth building? | After market validation |
| 11 | **Product Build** | Core features, user flow, tech stack, priority order | Pre-development planning |
| 12 | **Proof and Results** | Evidence that the solution works: feedback, case studies, metrics | After early users test it |
| 13 | **First Paying Customers** | Pricing model, sales plan, onboarding, payment flow | When ready to charge |
| 14 | **Growth** | Acquisition channels, ads, content, referrals, retention | After first revenue |
| 15 | **Decision** | Go / Adjust / Stop — with reasons and next actions | After every major milestone |

---

## A-to-Z Workflow

### Scenario 1: Client Brings a SaaS Idea

This is the most common scenario. A lead or existing client says "I want to build a SaaS product."

#### Step 1: Create the Discovery Plan

1. Go to **SaaS Startups > Create**
2. Fill in:
   - **Code**: `SS-001` (or your convention)
   - **Name**: The idea name, e.g., "Invoice Automation for F&B"
   - **Description**: One-line summary
   - **Linked Lead**: Select the existing lead if one exists
3. Save — the system creates all 15 sections with "not started" status

> If you're creating this from a lead context, the name and description are pre-filled from the lead data.

#### Step 2: Fill in Discovery Sections (After Each Call)

**After the first call:**

1. Open the startup plan (click into it from the list)
2. The workspace shows the section navigator on the left, form on the right
3. Start with **Idea** section:
   - Project name: What the client calls it
   - Short description: What they described
   - Trigger: Why they want this ("our clients keep asking for...")
   - Why interesting: Your assessment ("large market, no good solution exists")
4. Click **Save Draft**
5. Move to **Problem** section:
   - Main problem: In the client's own words
   - Who has it: Be specific — "restaurant owners with 3+ locations"
   - Frequency: "Daily — every order creates this pain"
   - Why it matters: "They're losing X% revenue to manual errors"
6. Save Draft

**After the second call (deeper discovery):**

7. Fill in **Target Audience** with specifics
8. Fill in **Current Solutions** — what the client says they (and competitors) use
9. Fill in **Value Proposition** — why this idea would win

**After research:**

10. Fill in **Validation** — what needs to be proven and how

#### Step 3: Get AI Feedback

After filling in a section with substantive content:

1. Click the **"AI Review"** button (top-right of any section)
2. Wait 10-30 seconds — the AI analyzes your content
3. Review the feedback panel that appears:
   - **Score** (1-10): How strong this section is
   - **Verdict**: Strong / Promising / Needs Work / Weak
   - **Strengths**: What's solid
   - **Weaknesses**: What's flawed
   - **Gaps**: What's missing
   - **Questions to Ask**: Specific questions for your next client call
   - **Suggestions**: Actionable next steps

4. Use the "Questions to Ask" as your call prep for the next conversation
5. Re-fill the section after getting answers, then re-analyze

> The AI is intentionally critical. It acts like an investor doing due diligence, not a cheerleader. If it says "weak" — take that seriously.

#### Step 4: Mark Sections Complete

When you're confident a section is solid (either through content quality or AI score ≥ 7):

1. Click **"Mark Complete"** instead of "Save Draft"
2. The section shows a green checkmark in the sidebar
3. The overall progress bar updates
4. The system auto-advances the startup status:
   - All Discovery sections complete → status changes to **"Validating"**
   - MVP Scope complete → **"Building"**
   - Product Build complete → **"Launched"**
   - All sections complete → **"Growing"**

#### Step 5: Score the Overall Idea

Once you have at least a few sections filled in (ideally all of Discovery):

1. Click **"Score This Idea"** in the progress bar area
2. The AI analyzes ALL sections together and evaluates:
   - Coherence: Do the sections tell a consistent story?
   - Completeness: Are critical sections missing data?
   - Market fit: Does the problem-audience-solution triangle hold up?
   - Competitive position: Is there a real differentiator?
   - Business viability: Can this actually make money?
3. The overall assessment panel shows above the workspace

#### Step 6: Make a Decision

When you've completed enough sections to decide:

1. Go to the **Decision** section (#15)
2. Select: **Go** / **Adjust** / **Stop**
3. Fill in the reason and next actions
4. Mark complete

#### Step 7: Convert to Lead (if Go)

If the decision is "Go" and the plan isn't already linked to a lead:

1. Click **"Convert to Lead"** button in the header
2. The system creates a new lead with:
   - Company name from the Idea section's project name
   - Source: `saas_discovery`
   - Status: `qualified` (it's already been validated)
   - Notes: compiled summary from Idea, Problem, Audience, and Value Prop sections
3. The startup plan is linked to the new lead
4. You're redirected to the lead — continue with the normal sales workflow

---

### Scenario 2: Internal SaaS Idea

The agency has an idea for its own SaaS product (e.g., "What if we built a tool for X?").

1. Create a Discovery plan WITHOUT linking to a lead
2. Fill in sections based on team discussion and market research
3. Use AI Review aggressively — there's no client to challenge your assumptions, so the AI does it
4. If the decision is "Go", the "Convert to Lead" creates an internal lead to track investment

---

### Scenario 3: Quick Screening

A client mentions a SaaS idea casually. You want to do a quick viability check before investing serious time.

1. Create a Discovery plan with just the code and name
2. Fill in only the **Idea** and **Problem** sections (5 minutes)
3. Click "AI Review" on both
4. Check the scores:
   - Both ≥ 6: Worth deeper exploration — schedule a discovery call
   - Either < 4: Probably not viable — be honest with the client
   - Mixed: Fill in more sections before deciding

---

## David's Daily Routine

1. **Morning**: Check SaaS Startups list for plans in "Idea" or "Validating" status — these need attention
2. **Before a discovery call**: Open the relevant startup plan, read the AI feedback, note the "Questions to Ask"
3. **After a discovery call**: Immediately update the sections with what you learned. Don't wait.
4. **After updating**: Click "AI Review" on changed sections to see if the analysis shifts
5. **Weekly**: Review all active plans. Run "Score This Idea" on any that have been updated this week. Kill plans that have been stale for 2+ weeks with no progress.

---

## Understanding AI Scores

| Score | Verdict | What It Means | What To Do |
|-------|---------|---------------|------------|
| 9-10 | Strong | Clear problem, validated demand, strong differentiator. Rare. | Move fast. Convert to lead. Start scoping. |
| 7-8 | Promising | Solid foundation, minor gaps. Worth pursuing. | Fill gaps, one more validation round, then decide. |
| 5-6 | Needs Work | Interesting but unproven. Key assumptions need testing. | Don't build yet. Design a validation experiment. |
| 3-4 | Weak | Significant gaps or red flags. Needs major rework. | Have an honest conversation with the client. Pivot or kill. |
| 1-2 | Weak | Fundamentally flawed premise or no evidence of demand. | Kill it. Save everyone's time. |
| 0 | Insufficient Data | Section is empty. | Fill it in first. |

---

## Status Flow

```
idea → validating → building → launched → growing
                  ↘ paused (can resume)
                  ↘ stopped (killed)
```

Status auto-advances based on completed sections:
- **idea**: Default starting state
- **validating**: All Discovery sections (1-6) completed
- **building**: MVP Scope section completed
- **launched**: Product Build section completed
- **growing**: All sections completed

Manual overrides:
- **paused**: Set manually when a plan is on hold (client went quiet, priorities shifted)
- **stopped**: Set manually when the decision is "Stop" — killed ideas

---

## What AI/Agents Will Handle Next

### Near-term

| Current Manual Step | AI Agent Replacement |
|--------------------|---------------------|
| Writing section content | AI drafts from call transcripts or notes |
| Deciding what to ask next | AI generates call prep questions from gaps |
| Scoring sections | Already done — AI Review button |
| Scoring overall idea | Already done — Score This Idea button |

### Mid-term

| Current Manual Step | AI Agent Replacement |
|--------------------|---------------------|
| Market research for Current Solutions | AI scrapes competitors, generates landscape analysis |
| Pricing model design | AI suggests pricing based on market data + value prop |
| MVP scope definition | AI generates feature list from validated problem + audience |
| Landing page creation | AI generates landing page copy from sections 1-7 |

### Long-term (Slack/Chat Agent)

| Capability | How It Works |
|-----------|-------------|
| Slack: "What's the status of SS-003?" | Agent pulls plan data and gives summary |
| Slack: "Score the InvoiceBot idea" | Agent runs overall analysis and posts results |
| Slack: "I just had a call with Mette about her SaaS idea" | Agent asks questions, fills in Discovery sections from conversation |
| Chat: Live discovery session | Agent walks through sections interactively, asking questions and filling in content in real-time |

The agent infrastructure is already built (`App\Services\AI\AgentManager`). Adding Slack or chat capabilities means creating a new agent class and wiring it to a webhook controller — the core AI client and conversation management are ready.

---

## Technical Notes

### Setup

1. Add `ANTHROPIC_API_KEY=sk-ant-...` to `.env`
2. Run `php artisan migrate` (3 migrations for this module)
3. Seed permissions: `saas-startup.view`, `saas-startup.create`, `saas-startup.update`, `saas-startup.delete`
4. Add sidebar menu item in `app-layout.tsx`

### Architecture

```
config/ai.php                              ← API key, model, defaults
app/Services/AI/AnthropicClient.php        ← Anthropic Messages API (HTTP client)
app/Services/AI/Agent.php                  ← Base agent (system prompt, conversation)
app/Services/AI/AgentManager.php           ← Agent registry/factory
app/Services/AI/Agents/SaasDiscoveryAgent.php ← Discovery analysis agent
```

### Database

```
saas_startups
├── id, code, name, description
├── status (idea/validating/building/launched/growing/paused/stopped)
├── current_section (tracks progress)
├── overall_feedback (JSON — AI overall analysis)
├── analyzed_at
├── lead_id (FK → leads, nullable)
└── created_by (FK → users)

saas_startup_sections
├── id, saas_startup_id (FK)
├── section (idea/problem/target_audience/...)
├── content (JSON — section field data)
├── status (not_started/in_progress/completed)
├── feedback (JSON — AI section analysis)
├── analyzed_at
├── notes
└── completed_at
```

### Routes (13 total)

| Method | Path | Action |
|--------|------|--------|
| GET | `/backoffice/saas-startup` | Index (list) |
| GET | `/backoffice/saas-startup/fetch` | Fetch (paginated JSON) |
| GET | `/backoffice/saas-startup/create` | Create form |
| POST | `/backoffice/saas-startup` | Store |
| GET | `/backoffice/saas-startup/{id}` | Show (workspace) |
| GET | `/backoffice/saas-startup/{id}/edit` | Edit form |
| PUT | `/backoffice/saas-startup/{id}` | Update metadata |
| PUT | `/backoffice/saas-startup/{id}/section` | Update a section |
| POST | `/backoffice/saas-startup/{id}/analyze-section` | AI analyze one section |
| POST | `/backoffice/saas-startup/{id}/analyze-overall` | AI score the whole idea |
| POST | `/backoffice/saas-startup/{id}/convert-to-lead` | Convert to pipeline lead |
| POST | `/backoffice/saas-startup/destroy-bulk` | Bulk delete |
| DELETE | `/backoffice/saas-startup/{id}` | Delete |

### Permissions

```
saas-startup.view
saas-startup.create
saas-startup.update
saas-startup.delete
```

---

## Simulating a Full Discovery Workflow

Use this checklist to test the complete flow with a sample idea:

### Setup
- [ ] Ensure `ANTHROPIC_API_KEY` is set in `.env`
- [ ] Run migrations
- [ ] Seed permissions
- [ ] Assign permissions to your role

### Step 1: Create Plan
- [ ] Go to SaaS Startups > Create
- [ ] Enter: code "SS-TEST", name "Restaurant Inventory Tracker"
- [ ] Save — verify plan appears in list with "Idea" status and 0% progress
- [ ] Click into the plan — verify all 15 sections show in sidebar

### Step 2: Fill Idea Section
- [ ] Click "Idea" in the sidebar
- [ ] Fill in: project name "RestockBot", description, trigger, why interesting
- [ ] Click "Save Draft" — verify section shows blue dot (in_progress)
- [ ] Click "AI Review" — verify feedback panel appears with score

### Step 3: Fill Problem Section
- [ ] Click "Problem" in the sidebar
- [ ] Fill in all fields with substantive content
- [ ] Click "Mark Complete" — verify green checkmark
- [ ] Progress bar should show 1/15 completed

### Step 4: Complete Discovery Phase
- [ ] Fill in and mark complete: Target Audience, Current Solutions, Value Proposition, Validation
- [ ] Verify status auto-advances to "Validating" after all 6 are done
- [ ] Progress bar should show 6/15

### Step 5: Overall AI Score
- [ ] Click "Score This Idea"
- [ ] Wait for analysis
- [ ] Verify overall feedback panel appears with score, verdict, strengths, weaknesses

### Step 6: Convert to Lead
- [ ] Click "Convert to Lead"
- [ ] Verify redirect to Lead detail page
- [ ] Lead should have source "saas_discovery", status "qualified"
- [ ] Lead notes should contain discovery summary
- [ ] Go back to startup plan — verify "Lead: LD-XXXX" link appears in header

### Verification
- [ ] SaaS Startups list shows correct status, phase, and progress
- [ ] Linked lead exists in Lead pipeline
- [ ] AI feedback is persisted (refresh page — feedback still there)
