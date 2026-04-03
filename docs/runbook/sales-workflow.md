# Sales Workflow Runbook

This is the operational playbook for the Kawakib/Ahensi sales process. It covers every step from new inquiry to paid invoice, what you need to do manually, what the system handles, and what will eventually be automated with AI/OpenClaw.

---

## Quick Reference: What Needs Manual Input

| Step | Manual? | What You Enter |
|------|---------|----------------|
| New lead arrives (public form) | No | Client fills the form |
| New lead (internal) | Yes | Company, contact, email, value, source |
| Qualify lead | Yes | Change status to "qualified" |
| Log activity (call/email/meeting) | Yes | Type + description |
| Create follow-up | Yes | Type, due date, assignee, note |
| Create client record | Yes | Company details, contact info |
| Create proposal | Yes | Title, items, pricing, terms |
| Send proposal to client | Yes | Click "Mark as Sent", share link |
| Client views proposal | No | Auto-tracked when they open the link |
| Client accepts/rejects | No | Client clicks accept/reject on public link |
| Lead marked as won/lost | No | Auto-synced from proposal accept/reject |
| Create project | Yes | Confirm pre-filled data from proposal |
| Create invoice | Yes | Confirm pre-filled data, add bank details |
| Send invoice | Yes | Click "Mark as Sent", share link |
| Client views invoice | No | Auto-tracked when they open the link |
| Record payment | Yes | Amount, method, reference number |

---

## A-to-Z Workflow

### Phase 1: Lead Capture

**How leads enter the system:**

1. **Public inquiry form** — A potential client fills out the form on your website. The system auto-creates a lead with status "inquiry". You see it in the Pipeline view and the Command Center's Priority Action Queue.

2. **Internal creation** — You meet someone at a networking event, get a referral, or cold outreach gets a response. Go to **Leads > Create** and fill in:
   - Company name (required)
   - Contact name (required)
   - Email (required)
   - Phone, website, industry (fill what you know)
   - Source (referral/organic/ads/cold_outreach/social_media)
   - Estimated value (even a rough guess helps pipeline forecasting)
   - Assign to yourself

**What the system does automatically:**
- Generates lead code (LD-0001, LD-0002, etc.)
- Sets status to "inquiry"
- Checks for duplicate companies/emails and warns you
- Starts the stale timer (3 days for inquiry before it flags)

> **AI replacement later:** Lead enrichment (auto-fill company info from domain), lead scoring from external signals, auto-assignment based on territory/workload.

---

### Phase 2: First Response

**Your goal:** Respond within 24 hours. The Command Center tracks your average response time.

1. Open the lead from the Priority Action Queue (tagged "Respond")
2. Review the inquiry details
3. Make first contact — call, email, or WhatsApp
4. **Log the activity:** On the lead detail page, go to Activity Timeline and add:
   - Type: call / email / meeting
   - Description: Brief summary of what was discussed

5. **Create a follow-up:** Schedule your next action:
   - Type: call / email / meeting / send_proposal
   - Due date: When you need to do it
   - Assign to yourself
   - Note: What needs to happen (e.g., "Send capabilities deck")

**What the system does automatically:**
- Records activity timestamp (used for lead scoring and stale detection)
- Resets the stale timer
- Shows follow-up in Command Center when it's due

> **AI replacement later:** Auto-draft first response email, suggest talking points based on lead industry, auto-schedule follow-up with suggested timing.

---

### Phase 3: Qualification

**When to qualify:** After initial conversations confirm the lead is real — they have budget, timeline, need, and decision-making authority.

1. On the lead detail page, change status from "inquiry" to **"qualified"**
2. Update fields if you learned more:
   - Estimated value (refine the number)
   - Contact role (who is the decision maker?)
   - Add additional contacts if needed (Lead Contacts section)
3. Continue logging activities and creating follow-ups

**Stale thresholds change per stage:**
- Inquiry: 3 days without activity → flagged stale
- Qualified: 5 days
- Proposal Sent: 7 days
- Negotiating: 10 days

> **AI replacement later:** Auto-qualification scoring based on conversation analysis, BANT detection from activity logs, suggest when to advance stage.

---

### Phase 4: Proposal

**Before creating a proposal, you need a Client record.**

#### 4a. Create Client (if new)

Go to **Clients > Create** and enter:
- Name (company name — often same as lead's company_name)
- Type (company/individual/agency)
- Email, phone, website
- Contact person, contact role
- Industry
- Address, city

> **AI replacement later:** Auto-create client from lead data, deduplicate against existing clients.

#### 4b. Create Proposal

Go to **Proposals > Create**:

1. Link to the lead (select from dropdown)
2. Select the client
3. Fill in:
   - Title (e.g., "Website Redesign for Acme Corp")
   - Summary (project overview)
   - Valid until (proposal expiration date — set 14-30 days)
   - Currency (defaults to IDR)

4. Add line items:
   - Title (deliverable name, e.g., "UX Design Phase")
   - Description (scope details)
   - Quantity + Unit (e.g., 1 project, 40 hours)
   - Unit price
   - Estimated hours (for internal margin calculation)
   - Cost rate (your internal hourly cost)

5. Set financial terms:
   - Discount (if any)
   - Tax rate (defaults to 11%)
   - Payment terms in the Terms field

6. Save as **Draft** first. Review everything.

**Using templates:** If you have proposal templates set up, go to **Proposal Templates** first and create reusable templates for common project types. When creating a proposal, you can apply a template to pre-fill items.

> **AI replacement later:** Auto-generate proposal from conversation history, suggest pricing based on historical win rates, auto-fill scope from discovery call notes.

#### 4c. Send Proposal

1. Review the draft one more time
2. Click **"Mark as Sent"** — this changes status and records the timestamp
3. Copy the public proposal link
4. Send the link to the client via email/WhatsApp
5. Update the lead status to **"proposal_sent"**

**What the system does automatically:**
- Generates a unique public token URL
- Tracks when client opens the link (status → "viewed")
- Shows in Command Center as "Hot" when viewed
- Proposal versioning: if you edit after sending, a snapshot is saved

> **AI replacement later:** Auto-send via email integration, personalized follow-up sequences if no response, notify you instantly when client views.

---

### Phase 5: Negotiation

**When the client has questions, wants changes, or is comparing options.**

1. Update lead status to **"negotiating"** if discussions begin
2. Log all conversations as activities
3. If proposal needs changes:
   - Edit the proposal (system auto-creates a version snapshot)
   - Re-send with updated link (same URL, updated content)
4. Create follow-ups for each next step
5. Watch the Command Center for:
   - **Hot proposals** — client viewed but hasn't decided (follow up!)
   - **Expiring proposals** — valid_until approaching (extend or close)

> **AI replacement later:** Objection handling suggestions, auto-detect negotiation patterns, suggest optimal discount/terms based on deal size and client profile.

---

### Phase 6: Closing

**The client decides — you don't need to do anything here.**

#### If Accepted:
1. Client clicks "Accept" on the public proposal page
2. **System automatically:**
   - Sets proposal status to "accepted"
   - Records accepted_at timestamp
   - Sets linked lead status to **"won"**
   - Shows as a win in the Command Center

#### If Rejected:
1. Client clicks "Reject" on the public proposal page
2. Client optionally enters a rejection reason
3. **System automatically:**
   - Sets proposal status to "rejected"
   - Records rejected_at timestamp and reason
   - Sets linked lead status to **"lost"**

#### If No Response (manual close):
1. If client goes silent and you decide to close:
   - Update lead status to **"won"** or **"lost"** manually
   - Select win/loss reason from the dropdown
   - Add a reason note for future reference

> **AI replacement later:** Auto-detect stale negotiations, suggest re-engagement timing, draft "checking in" messages.

---

### Phase 7: Project Setup

**After proposal is accepted, create the project.**

1. Go to **Projects > Create** (or navigate from the accepted proposal)
2. If coming from proposal, fields are pre-filled:
   - Name = proposal title
   - Client = proposal's client
   - Budget = proposal total
   - Estimated hours = sum of proposal item hours
3. Review and adjust:
   - Set start date and due date
   - Choose project type (fixed_price / time_materials / retainer)
   - Set priority
4. Save — project starts in "draft" status
5. Change to **"active"** when work begins

> **AI replacement later:** Auto-create project on proposal acceptance, auto-generate task list from proposal items, auto-assign team members based on skills/availability.

---

### Phase 8: Invoicing

#### 8a. Create Invoice

Go to **Invoices > Create** (or from project/proposal):

1. If from proposal, items are pre-filled
2. Fill in:
   - Invoice code (e.g., INV/2026/04/001)
   - Client (pre-filled if from proposal)
   - Title
   - Issue date (today)
   - Due date (issue date + payment terms, e.g., +14 days)
   - Line items (confirm from proposal or add new)
   - Bank details (your account info for payment)
   - Tax rate, discount (carried from proposal)

3. Save as **Draft**, review, then click **"Mark as Sent"**
4. Copy public invoice link and send to client

**What the system does automatically:**
- Generates unique public token URL
- Tracks when client views
- Calculates overdue status when due_date passes
- Shows in Command Center's Collection Tracker

> **AI replacement later:** Auto-generate invoice on milestone completion, auto-send at scheduled intervals for retainers, payment reminders on auto-pilot.

#### 8b. Record Payment

When client pays:

1. Open the invoice
2. Click **"Mark as Paid"**
3. Enter:
   - Paid amount (pre-filled with invoice total)
   - Payment method (bank_transfer / credit_card / cash / etc.)
   - Payment reference (transaction ID, transfer receipt number)
4. Confirm

**What the system does automatically:**
- Records paid_at timestamp
- Updates invoice status to "paid"
- Removes from Collection Tracker overdue lists
- Reflects in revenue metrics on Command Center

> **AI replacement later:** Bank statement reconciliation, auto-match payments to invoices, auto-send thank you + receipt.

---

## Simulating a Full A-to-Z Workflow

Use this checklist to test the complete sales cycle with a sample deal:

### Setup
- [ ] Log in to backoffice

### Step 1: Create Lead
- [ ] Go to Leads > Create
- [ ] Enter: company "Test Corp", contact "John Doe", email "john@test.com"
- [ ] Set source to "referral", estimated value to 50,000,000 IDR
- [ ] Assign to yourself
- [ ] Save — verify lead appears in Pipeline (inquiry stage)
- [ ] Check Command Center — should show "Respond" action

### Step 2: First Response
- [ ] Open lead detail
- [ ] Add activity: type=call, description="Introductory call, discussed website redesign needs"
- [ ] Create follow-up: type=email, due=tomorrow, note="Send capabilities deck"
- [ ] Verify stale timer reset in Command Center

### Step 3: Qualify
- [ ] Change lead status to "qualified"
- [ ] Update estimated value if refined
- [ ] Add follow-up: type=meeting, due=3 days, note="Discovery session"
- [ ] Log meeting activity after it happens

### Step 4: Create Client
- [ ] Go to Clients > Create
- [ ] Enter Test Corp details
- [ ] Save

### Step 5: Create & Send Proposal
- [ ] Go to Proposals > Create
- [ ] Link to the Test Corp lead
- [ ] Select Test Corp as client
- [ ] Add title: "Website Redesign — Test Corp"
- [ ] Add 3 items (e.g., UX Design, Development, QA)
- [ ] Set valid_until to 14 days from now
- [ ] Save as draft, review
- [ ] Click "Mark as Sent"
- [ ] Copy public link
- [ ] Update lead status to "proposal_sent"

### Step 6: Simulate Client View
- [ ] Open the public proposal link in an incognito browser
- [ ] Verify proposal displays correctly
- [ ] Proposal status should auto-change to "viewed"
- [ ] Check Command Center — should show "Hot" proposal

### Step 7: Accept Proposal
- [ ] On the public proposal page, click Accept
- [ ] Verify: proposal status = "accepted"
- [ ] Verify: lead status auto-changed to "won"
- [ ] Check Command Center — should show in Recent Wins

### Step 8: Create Project
- [ ] Go to Projects > Create with the proposal reference
- [ ] Confirm pre-filled data
- [ ] Save, then activate

### Step 9: Create & Send Invoice
- [ ] Go to Invoices > Create from proposal
- [ ] Confirm items, add bank details
- [ ] Set issue date = today, due date = +14 days
- [ ] Save, mark as sent
- [ ] Open public invoice link in incognito — verify viewed

### Step 10: Record Payment
- [ ] Mark invoice as paid
- [ ] Enter: amount = invoice total, method = bank_transfer, reference = "TRX-001"
- [ ] Verify invoice status = "paid"
- [ ] Check Command Center — revenue should update

### Verification
- [ ] Command Center shows updated pipeline, revenue, collection metrics
- [ ] Lead pipeline reflects the won deal
- [ ] Win rate calculation includes this deal

---

## What AI/OpenClaw Will Replace

### Phase 1 — Near-term (OpenClaw integration)

| Current Manual Step | AI Replacement |
|--------------------|--------------------|
| Logging call/email/meeting activities | Auto-log from email/calendar sync |
| Creating follow-ups | Auto-suggest next best action with optimal timing |
| First response drafting | AI-drafted response based on inquiry + templates |
| "When should I follow up?" | Smart reminders based on client engagement signals |
| Sending proposal/invoice links | Auto-send via connected email with tracking |
| Payment reminder emails | Auto-send on schedule with escalation |

### Phase 2 — Mid-term

| Current Manual Step | AI Replacement |
|--------------------|--------------------|
| Lead qualification | Auto-score + recommend stage advancement |
| Proposal content generation | AI-generated scope/pricing from discovery notes |
| Client creation | Auto-create from lead data with enrichment |
| Negotiation strategy | Objection handling suggestions, win probability |
| Invoice timing | Auto-generate on milestone completion |

### Phase 3 — Long-term

| Current Manual Step | AI Replacement |
|--------------------|--------------------|
| Lead discovery | AI identifies prospects from market signals |
| Proposal pricing optimization | Dynamic pricing based on win rate data |
| Payment reconciliation | Bank statement auto-matching |
| Re-engagement campaigns | Auto-draft + schedule for lost leads |
| Sales forecasting | ML-based prediction from pipeline + activity data |

---

## Daily Routine for Sales Person

1. **Morning (5 min):** Open Command Center. Work the Priority Action Queue top-to-bottom.
2. **Before each call/meeting:** Check lead detail for context — recent activities, follow-ups, contacts.
3. **After each call/meeting:** Log activity immediately. Don't wait — you'll forget details.
4. **Before logging off:** Create follow-ups for tomorrow. Check nothing is overdue.
5. **Weekly (15 min):** Review Pipeline Health for stuck leads. Check Collection Tracker for unpaid invoices. Review Activity Scorecard — are you doing enough outreach?
