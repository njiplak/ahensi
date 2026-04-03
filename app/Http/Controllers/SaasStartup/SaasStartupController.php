<?php

namespace App\Http\Controllers\SaasStartup;

use App\Contract\SaasStartup\SaasStartupContract;
use App\Http\Controllers\Controller;
use App\Http\Requests\SaasStartupRequest;
use App\Http\Requests\SaasStartupSectionRequest;
use App\Models\Lead;
use App\Models\SaasStartup;
use App\Services\AI\AgentManager;
use App\Utils\WebResponse;
use Exception;
use Illuminate\Http\Request;
use Inertia\Inertia;

class SaasStartupController extends Controller
{
    protected SaasStartupContract $service;

    public function __construct(SaasStartupContract $service)
    {
        $this->service = $service;
    }

    public function index()
    {
        return Inertia::render('saas-startup/index');
    }

    public function fetch()
    {
        $data = $this->service->all(
            allowedFilters: ['name', 'status'],
            allowedSorts: ['name', 'status', 'created_at'],
            withPaginate: true,
            perPage: request()->get('per_page', 10),
        );

        if (is_array($data) && isset($data['items'])) {
            $data['items'] = collect($data['items'])->map(function ($item) {
                $item->completion = $item->completionPercentage();
                $item->phase = $item->currentPhase();
                return $item;
            })->all();
        }

        return response()->json($data);
    }

    public function create(Request $request)
    {
        $prefill = [];

        if ($request->has('lead_id')) {
            $lead = Lead::findOrFail($request->lead_id);
            $prefill = [
                'lead_id' => $lead->id,
                'name' => $lead->company_name,
                'description' => $lead->notes,
            ];
        }

        return Inertia::render('saas-startup/form', [
            'leads' => $this->getLeadOptions(),
            'prefill' => $prefill,
        ]);
    }

    public function store(SaasStartupRequest $request)
    {
        $payloads = $request->validated();
        $payloads['created_by'] = auth()->id();

        $data = $this->service->createWithSections($payloads);

        return WebResponse::response($data, 'backoffice.saas-startup.index');
    }

    public function show($id)
    {
        $data = $this->service->findWithSections($id);

        if ($data instanceof \Exception) {
            abort(404);
        }

        $data->completion = $data->completionPercentage();
        $data->phase = $data->currentPhase();

        return Inertia::render('saas-startup/show', [
            'startup' => $data,
            'sectionConfig' => $this->getSectionConfig(),
        ]);
    }

    public function edit($id)
    {
        $data = $this->service->find($id);

        return Inertia::render('saas-startup/form', [
            'startup' => $data,
            'leads' => $this->getLeadOptions(),
        ]);
    }

    public function update(SaasStartupRequest $request, $id)
    {
        $payloads = $request->validated();
        $data = $this->service->update($id, $payloads);

        return WebResponse::response($data, 'backoffice.saas-startup.index');
    }

    public function updateSection(SaasStartupSectionRequest $request, $id)
    {
        $payloads = $request->validated();

        $data = $this->service->updateSection(
            $id,
            $payloads['section'],
            $payloads['content'],
            $payloads['status'],
        );

        // Auto-advance the startup status based on completed sections
        if (!($data instanceof \Exception)) {
            $this->service->advanceStatus($id);
        }

        return WebResponse::response($data, ['backoffice.saas-startup.show', ['id' => $id]]);
    }

    public function destroy($id)
    {
        $data = $this->service->destroy($id);

        return WebResponse::response($data, 'backoffice.saas-startup.index');
    }

    public function destroy_bulk()
    {
        $data = $this->service->bulkDeleteByIds(request()->ids ?? []);

        return WebResponse::response($data, 'backoffice.saas-startup.index');
    }

    public function convertToLead($id)
    {
        $startup = $this->service->findWithSections($id);

        if ($startup instanceof \Exception) {
            abort(404);
        }

        $ideaSection = $startup->sections->firstWhere('section', 'idea');
        $problemSection = $startup->sections->firstWhere('section', 'problem');
        $audienceSection = $startup->sections->firstWhere('section', 'target_audience');
        $valueSection = $startup->sections->firstWhere('section', 'value_proposition');

        $notes = collect([
            '--- SaaS Discovery: ' . $startup->name . ' (' . $startup->code . ') ---',
            '',
            $ideaSection?->content ? 'IDEA: ' . ($ideaSection->content['description'] ?? '') : null,
            $problemSection?->content ? 'PROBLEM: ' . ($problemSection->content['main_problem'] ?? '') : null,
            $audienceSection?->content ? 'AUDIENCE: ' . ($audienceSection->content['customer_type'] ?? '') . ' / ' . ($audienceSection->content['industry'] ?? '') : null,
            $valueSection?->content ? 'VALUE PROP: ' . ($valueSection->content['main_benefit'] ?? '') : null,
        ])->filter()->implode("\n");

        $lead = Lead::create([
            'code' => 'LD-' . strtoupper(substr(md5($startup->id . now()), 0, 6)),
            'company_name' => $ideaSection?->content['project_name'] ?? $startup->name,
            'source' => 'saas_discovery',
            'status' => 'qualified',
            'notes' => $notes,
            'assigned_to' => auth()->id(),
            'created_by' => auth()->id(),
        ]);

        // Link the startup back to the newly created lead
        $startup->update(['lead_id' => $lead->id]);

        return WebResponse::response($lead, ['backoffice.lead.show', ['id' => $lead->id]]);
    }

    public function analyzeSection(Request $request, $id, AgentManager $agents)
    {
        $request->validate([
            'section' => ['required', 'string', 'in:' . implode(',', SaasStartup::SECTION_KEYS)],
        ]);

        $startup = $this->service->findWithSections($id);

        if ($startup instanceof Exception) {
            return response()->json(['error' => 'Startup not found'], 404);
        }

        $sectionKey = $request->input('section');
        $sectionModel = $startup->sections->firstWhere('section', $sectionKey);

        if (!$sectionModel || !$sectionModel->hasContent()) {
            return response()->json(['error' => 'Section has no content to analyze'], 422);
        }

        $sectionConfig = collect($this->getSectionConfig())->firstWhere('key', $sectionKey);

        try {
            $agent = $agents->agent('saas-discovery');
            $feedback = $agent->analyzeSection(
                $sectionConfig['label'],
                $sectionConfig['description'],
                $sectionModel->content,
            );

            $sectionModel->update([
                'feedback' => $feedback,
                'analyzed_at' => now(),
            ]);

            return response()->json([
                'feedback' => $feedback,
                'analyzed_at' => now()->toISOString(),
            ]);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    public function analyzeOverall($id, AgentManager $agents)
    {
        $startup = $this->service->findWithSections($id);

        if ($startup instanceof Exception) {
            return response()->json(['error' => 'Startup not found'], 404);
        }

        $sectionConfigMap = collect($this->getSectionConfig())->keyBy('key');

        $sectionsData = $startup->sections->map(function ($section) use ($sectionConfigMap) {
            $config = $sectionConfigMap->get($section->section);
            return [
                'section' => $section->section,
                'label' => $config['label'] ?? $section->section,
                'content' => $section->content,
            ];
        })->all();

        try {
            $agent = $agents->agent('saas-discovery');
            $feedback = $agent->analyzeOverall($startup->name, $sectionsData);

            $startup->update([
                'overall_feedback' => $feedback,
                'analyzed_at' => now(),
            ]);

            return response()->json([
                'feedback' => $feedback,
                'analyzed_at' => now()->toISOString(),
            ]);
        } catch (Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    }

    private function getLeadOptions(): array
    {
        return Lead::whereNotIn('status', ['lost'])
            ->select('id', 'code', 'company_name')
            ->orderByDesc('created_at')
            ->get()
            ->map(fn ($l) => [
                'id' => $l->id,
                'label' => $l->code . ' — ' . $l->company_name,
            ])
            ->all();
    }

    private function getSectionConfig(): array
    {
        return [
            [
                'key' => 'idea',
                'label' => 'Idea',
                'description' => 'What is the idea?',
                'why' => 'This defines the starting point. It should explain in simple words what the startup is about.',
                'phase' => 'discovery',
                'order' => 1,
                'fields' => [
                    ['key' => 'project_name', 'label' => 'Project Name', 'type' => 'text', 'placeholder' => 'e.g. TaskFlow, InvoiceBot'],
                    ['key' => 'description', 'label' => 'Short Idea Description', 'type' => 'textarea', 'placeholder' => 'Describe the idea in 1-2 sentences...'],
                    ['key' => 'trigger', 'label' => 'What Triggered the Idea', 'type' => 'textarea', 'placeholder' => 'What observation, frustration, or request sparked this?'],
                    ['key' => 'why_interesting', 'label' => 'Why This Looks Interesting', 'type' => 'textarea', 'placeholder' => 'What makes this worth exploring?'],
                ],
            ],
            [
                'key' => 'problem',
                'label' => 'Problem',
                'description' => 'What problem are we solving?',
                'why' => 'A SaaS should solve a real problem, not just be a nice idea. This section makes the problem clear.',
                'phase' => 'discovery',
                'order' => 2,
                'fields' => [
                    ['key' => 'main_problem', 'label' => 'Main Problem', 'type' => 'textarea', 'placeholder' => 'What is the core problem?'],
                    ['key' => 'who_has_it', 'label' => 'Who Has This Problem', 'type' => 'textarea', 'placeholder' => 'Who experiences this problem most?'],
                    ['key' => 'frequency', 'label' => 'How Often It Happens', 'type' => 'textarea', 'placeholder' => 'Daily? Weekly? Seasonally?'],
                    ['key' => 'why_matters', 'label' => 'Why It Matters', 'type' => 'textarea', 'placeholder' => 'What is the cost of not solving this?'],
                ],
            ],
            [
                'key' => 'target_audience',
                'label' => 'Target Audience',
                'description' => 'Who is this for?',
                'why' => 'You need to know exactly who the product is for before you can validate, market, or build it properly.',
                'phase' => 'discovery',
                'order' => 3,
                'fields' => [
                    ['key' => 'customer_type', 'label' => 'Main Customer Type', 'type' => 'text', 'placeholder' => 'e.g. Small business owners, freelancers, agencies'],
                    ['key' => 'user_group', 'label' => 'Specific User Group', 'type' => 'text', 'placeholder' => 'e.g. Marketing managers at 10-50 person companies'],
                    ['key' => 'industry', 'label' => 'Industry or Niche', 'type' => 'text', 'placeholder' => 'e.g. E-commerce, healthcare, education'],
                    ['key' => 'who_feels_most', 'label' => 'Who Feels the Problem Most', 'type' => 'textarea', 'placeholder' => 'Which specific role or persona is in the most pain?'],
                ],
            ],
            [
                'key' => 'current_solutions',
                'label' => 'Current Solutions',
                'description' => 'How do people solve this today?',
                'why' => 'This shows what already exists, what people are used to, and where the gaps are.',
                'phase' => 'discovery',
                'order' => 4,
                'fields' => [
                    ['key' => 'tools_services', 'label' => 'Current Tools or Services', 'type' => 'textarea', 'placeholder' => 'What tools do people currently use?'],
                    ['key' => 'manual_workarounds', 'label' => 'Manual Workarounds', 'type' => 'textarea', 'placeholder' => 'What manual or hacky methods are people using?'],
                    ['key' => 'competitors', 'label' => 'Competitors', 'type' => 'textarea', 'placeholder' => 'List direct and indirect competitors...'],
                    ['key' => 'whats_missing', 'label' => 'What Is Missing in Current Solutions', 'type' => 'textarea', 'placeholder' => 'What gaps or frustrations exist with current options?'],
                ],
            ],
            [
                'key' => 'value_proposition',
                'label' => 'Value Proposition',
                'description' => 'Why would someone choose this solution?',
                'why' => 'This explains the real value of the startup and what makes it worth using.',
                'phase' => 'discovery',
                'order' => 5,
                'fields' => [
                    ['key' => 'main_benefit', 'label' => 'Main Benefit', 'type' => 'textarea', 'placeholder' => 'What is the single biggest benefit?'],
                    ['key' => 'what_becomes_better', 'label' => 'What Becomes Easier, Faster, Cheaper, or Better', 'type' => 'textarea', 'placeholder' => 'Concrete improvements users will experience...'],
                    ['key' => 'why_different', 'label' => 'Why This Is Different', 'type' => 'textarea', 'placeholder' => 'What makes this stand out from alternatives?'],
                    ['key' => 'why_care', 'label' => 'Why Users Should Care', 'type' => 'textarea', 'placeholder' => 'Why should someone stop what they are doing and try this?'],
                ],
            ],
            [
                'key' => 'validation',
                'label' => 'Validation',
                'description' => 'How do we confirm the problem is real?',
                'why' => 'Before building too much, the idea needs proof. This section is about collecting signals from the market.',
                'phase' => 'discovery',
                'order' => 6,
                'fields' => [
                    ['key' => 'what_to_validate', 'label' => 'What Needs to Be Validated', 'type' => 'textarea', 'placeholder' => 'What assumptions must be proven true?'],
                    ['key' => 'how_to_validate', 'label' => 'How It Will Be Validated', 'type' => 'textarea', 'placeholder' => 'Interviews? Surveys? Landing page? Ad test?'],
                    ['key' => 'who_to_speak', 'label' => 'Who to Speak With', 'type' => 'textarea', 'placeholder' => 'Specific people, roles, or communities to reach out to...'],
                    ['key' => 'proof_needed', 'label' => 'What Proof Would Be Enough to Continue', 'type' => 'textarea', 'placeholder' => 'Define the minimum signal: X signups, Y interviews, Z responses...'],
                ],
            ],
            [
                'key' => 'landing_page_offer',
                'label' => 'Landing Page Offer',
                'description' => 'What are we offering first?',
                'why' => 'This is the first public test. It helps measure real interest before building the full system.',
                'phase' => 'market_test',
                'order' => 7,
                'fields' => [
                    ['key' => 'headline', 'label' => 'Headline', 'type' => 'text', 'placeholder' => 'The main hook / headline for the landing page'],
                    ['key' => 'problem_statement', 'label' => 'Problem Statement', 'type' => 'textarea', 'placeholder' => 'How you describe the problem to visitors...'],
                    ['key' => 'offer', 'label' => 'Offer', 'type' => 'textarea', 'placeholder' => 'What exactly are you offering?'],
                    ['key' => 'call_to_action', 'label' => 'Call to Action', 'type' => 'text', 'placeholder' => 'e.g. Join the waitlist, Get early access, Try it free'],
                    ['key' => 'waitlist_message', 'label' => 'Waitlist or Signup Message', 'type' => 'textarea', 'placeholder' => 'What happens after they sign up?'],
                    ['key' => 'why_signup_now', 'label' => 'Why People Should Sign Up Now', 'type' => 'textarea', 'placeholder' => 'What urgency or incentive drives immediate action?'],
                ],
            ],
            [
                'key' => 'market_response',
                'label' => 'Market Response',
                'description' => 'What happened when people saw the offer?',
                'why' => 'This shows if the market actually cares. Real response matters more than internal opinions.',
                'phase' => 'market_test',
                'order' => 8,
                'fields' => [
                    ['key' => 'traffic', 'label' => 'Traffic', 'type' => 'text', 'placeholder' => 'Total visitors / impressions'],
                    ['key' => 'clicks', 'label' => 'Clicks', 'type' => 'text', 'placeholder' => 'CTA clicks or engagement actions'],
                    ['key' => 'signups', 'label' => 'Signups', 'type' => 'text', 'placeholder' => 'Waitlist signups or email captures'],
                    ['key' => 'replies', 'label' => 'Replies', 'type' => 'text', 'placeholder' => 'Direct responses, DMs, emails received'],
                    ['key' => 'lead_quality', 'label' => 'Quality of Leads', 'type' => 'textarea', 'placeholder' => 'Are these the right people? Decision makers?'],
                    ['key' => 'main_feedback', 'label' => 'Main Feedback', 'type' => 'textarea', 'placeholder' => 'What are people saying? Common themes?'],
                ],
            ],
            [
                'key' => 'early_users',
                'label' => 'Early Users',
                'description' => 'Who are the first people we can work with?',
                'why' => 'The first users help shape the product and prove whether it delivers real value.',
                'phase' => 'market_test',
                'order' => 9,
                'fields' => [
                    ['key' => 'first_interested', 'label' => 'First Interested Users', 'type' => 'textarea', 'placeholder' => 'Names, companies, or profiles of interested people...'],
                    ['key' => 'pilot_users', 'label' => 'Pilot Users', 'type' => 'textarea', 'placeholder' => 'Who has agreed to test or use the product?'],
                    ['key' => 'what_they_want', 'label' => 'What They Want Most', 'type' => 'textarea', 'placeholder' => 'Top priorities from early user conversations...'],
                    ['key' => 'willing_to_test', 'label' => 'What They Are Willing to Test', 'type' => 'textarea', 'placeholder' => 'Features or workflows they will actively try...'],
                ],
            ],
            [
                'key' => 'mvp_scope',
                'label' => 'MVP Scope',
                'description' => 'What is the smallest version worth building?',
                'why' => 'This keeps the product focused. It stops the team from building too much too early.',
                'phase' => 'build_and_scale',
                'order' => 10,
                'fields' => [
                    ['key' => 'must_have', 'label' => 'Must-Have Features', 'type' => 'textarea', 'placeholder' => 'Features the MVP cannot ship without...'],
                    ['key' => 'nice_to_have', 'label' => 'Nice-to-Have Features', 'type' => 'textarea', 'placeholder' => 'Features that can wait for v2...'],
                    ['key' => 'manual_steps', 'label' => 'Manual Steps Allowed at the Start', 'type' => 'textarea', 'placeholder' => 'What can be done manually before automating?'],
                    ['key' => 'v1_must_achieve', 'label' => 'What Version 1 Must Achieve', 'type' => 'textarea', 'placeholder' => 'The success criteria for the first release...'],
                ],
            ],
            [
                'key' => 'product_build',
                'label' => 'Product Build',
                'description' => 'What needs to be built now?',
                'why' => 'This turns the validated idea into a real product plan.',
                'phase' => 'build_and_scale',
                'order' => 11,
                'fields' => [
                    ['key' => 'core_features', 'label' => 'Core Features', 'type' => 'textarea', 'placeholder' => 'List the features to build...'],
                    ['key' => 'user_flow', 'label' => 'User Flow', 'type' => 'textarea', 'placeholder' => 'How does the user move through the product?'],
                    ['key' => 'admin_flow', 'label' => 'Admin Flow', 'type' => 'textarea', 'placeholder' => 'What does the admin/backend need?'],
                    ['key' => 'data_needed', 'label' => 'Data Needed', 'type' => 'textarea', 'placeholder' => 'What data must be collected, stored, or processed?'],
                    ['key' => 'technical_notes', 'label' => 'Technical Notes', 'type' => 'textarea', 'placeholder' => 'Stack, integrations, infrastructure decisions...'],
                    ['key' => 'priority_order', 'label' => 'Priority Order', 'type' => 'textarea', 'placeholder' => 'What gets built first, second, third?'],
                ],
            ],
            [
                'key' => 'proof_results',
                'label' => 'Proof and Results',
                'description' => 'How do we prove the solution works?',
                'why' => 'Results build trust. This helps sales, marketing, and future growth.',
                'phase' => 'build_and_scale',
                'order' => 12,
                'fields' => [
                    ['key' => 'user_feedback', 'label' => 'User Feedback', 'type' => 'textarea', 'placeholder' => 'What are users saying about the product?'],
                    ['key' => 'case_studies', 'label' => 'Case Studies', 'type' => 'textarea', 'placeholder' => 'Real examples of users getting value...'],
                    ['key' => 'before_after', 'label' => 'Before and After Results', 'type' => 'textarea', 'placeholder' => 'Measurable improvements users experienced...'],
                    ['key' => 'testimonials', 'label' => 'Testimonials', 'type' => 'textarea', 'placeholder' => 'Quotes from satisfied users...'],
                    ['key' => 'key_numbers', 'label' => 'Key Numbers', 'type' => 'textarea', 'placeholder' => 'Metrics that prove value: time saved, revenue gained, etc.'],
                ],
            ],
            [
                'key' => 'first_customers',
                'label' => 'First Paying Customers',
                'description' => 'How do we get the first revenue?',
                'why' => 'The first paying customers prove that this is not just interest, but a real business.',
                'phase' => 'build_and_scale',
                'order' => 13,
                'fields' => [
                    ['key' => 'pricing_model', 'label' => 'Pricing Model', 'type' => 'textarea', 'placeholder' => 'Freemium? Flat rate? Per-seat? Usage-based?'],
                    ['key' => 'first_sales_plan', 'label' => 'First Sales Plan', 'type' => 'textarea', 'placeholder' => 'How will you close the first 10 customers?'],
                    ['key' => 'onboarding', 'label' => 'Onboarding Process', 'type' => 'textarea', 'placeholder' => 'How do new customers get started?'],
                    ['key' => 'payment', 'label' => 'How Payment Will Happen', 'type' => 'textarea', 'placeholder' => 'Stripe? Invoice? Payment terms?'],
                    ['key' => 'success_definition', 'label' => 'What Success Looks Like', 'type' => 'textarea', 'placeholder' => 'Define the milestone: X paying customers, Y MRR...'],
                ],
            ],
            [
                'key' => 'growth',
                'label' => 'Growth',
                'description' => 'How do we grow after validation?',
                'why' => 'Once the product works, growth needs structure so the startup can scale without chaos.',
                'phase' => 'build_and_scale',
                'order' => 14,
                'fields' => [
                    ['key' => 'acquisition_channels', 'label' => 'Main Acquisition Channels', 'type' => 'textarea', 'placeholder' => 'SEO? Paid ads? Partnerships? Community?'],
                    ['key' => 'ads_plan', 'label' => 'Ads Plan', 'type' => 'textarea', 'placeholder' => 'Paid advertising strategy and budget...'],
                    ['key' => 'content_plan', 'label' => 'Content Plan', 'type' => 'textarea', 'placeholder' => 'Blog, video, social media content strategy...'],
                    ['key' => 'referral_ideas', 'label' => 'Referral Ideas', 'type' => 'textarea', 'placeholder' => 'How can existing users bring in new users?'],
                    ['key' => 'sales_process', 'label' => 'Sales Process', 'type' => 'textarea', 'placeholder' => 'Self-serve? Sales-assisted? Enterprise sales?'],
                    ['key' => 'retention_plan', 'label' => 'Retention Plan', 'type' => 'textarea', 'placeholder' => 'How do you keep customers engaged and reduce churn?'],
                ],
            ],
            [
                'key' => 'decision',
                'label' => 'Decision',
                'description' => 'What is the next step?',
                'why' => 'Every stage should end with a decision, not confusion.',
                'phase' => 'build_and_scale',
                'order' => 15,
                'fields' => [
                    ['key' => 'decision_type', 'label' => 'Decision', 'type' => 'select', 'placeholder' => 'Select a decision', 'options' => [
                        ['value' => 'go', 'label' => 'Go — Move forward'],
                        ['value' => 'adjust', 'label' => 'Adjust — Pivot or change direction'],
                        ['value' => 'stop', 'label' => 'Stop — Kill this idea'],
                    ]],
                    ['key' => 'reason', 'label' => 'Reason for the Decision', 'type' => 'textarea', 'placeholder' => 'Why this decision? What evidence supports it?'],
                    ['key' => 'next_actions', 'label' => 'Next Actions', 'type' => 'textarea', 'placeholder' => 'Concrete next steps with owners and deadlines...'],
                ],
            ],
        ];
    }
}
