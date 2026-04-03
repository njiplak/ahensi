import type { Model } from './model';

export type SaasStartup = Model & {
    code: string;
    name: string;
    description: string | null;
    status: SaasStartupStatus;
    current_section: SectionKey;
    lead_id: number | null;
    created_by: number;
    overall_feedback: AIFeedback | null;
    analyzed_at: string | null;
    lead?: { id: number; code: string; company_name: string } | null;
    creator?: { id: number; name: string };
    sections?: SaasStartupSection[];
    completion?: number;
    phase?: Phase;
};

export type SaasStartupSection = Model & {
    saas_startup_id: number;
    section: SectionKey;
    content: Record<string, string | null> | null;
    status: SectionStatus;
    notes: string | null;
    feedback: AIFeedback | null;
    analyzed_at: string | null;
    completed_at: string | null;
};

export type AIFeedback = {
    score: number;
    verdict: 'strong' | 'promising' | 'needs_work' | 'weak' | 'insufficient_data';
    strengths: string[];
    weaknesses: string[];
    gaps: string[];
    questions: string[];
    suggestions: string[];
    summary: string;
};

export type SaasStartupStatus =
    | 'idea'
    | 'validating'
    | 'building'
    | 'launched'
    | 'growing'
    | 'paused'
    | 'stopped';

export type SectionStatus = 'not_started' | 'in_progress' | 'completed';

export type Phase = 'discovery' | 'market_test' | 'build_and_scale';

export type SectionKey =
    | 'idea'
    | 'problem'
    | 'target_audience'
    | 'current_solutions'
    | 'value_proposition'
    | 'validation'
    | 'landing_page_offer'
    | 'market_response'
    | 'early_users'
    | 'mvp_scope'
    | 'product_build'
    | 'proof_results'
    | 'first_customers'
    | 'growth'
    | 'decision';

export type SectionFieldOption = {
    value: string;
    label: string;
};

export type SectionField = {
    key: string;
    label: string;
    type: 'text' | 'textarea' | 'select';
    placeholder: string;
    options?: SectionFieldOption[];
};

export type SectionConfig = {
    key: SectionKey;
    label: string;
    description: string;
    why: string;
    phase: Phase;
    order: number;
    fields: SectionField[];
};

export const STATUS_LABELS: Record<SaasStartupStatus, string> = {
    idea: 'Idea',
    validating: 'Validating',
    building: 'Building',
    launched: 'Launched',
    growing: 'Growing',
    paused: 'Paused',
    stopped: 'Stopped',
};

export const STATUS_COLORS: Record<SaasStartupStatus, string> = {
    idea: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    validating: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    building: 'bg-amber-50 text-amber-700 ring-amber-600/10',
    launched: 'bg-purple-50 text-purple-700 ring-purple-700/10',
    growing: 'bg-green-50 text-green-700 ring-green-600/20',
    paused: 'bg-yellow-50 text-yellow-700 ring-yellow-600/10',
    stopped: 'bg-red-50 text-red-700 ring-red-600/10',
};

export const PHASE_LABELS: Record<Phase, string> = {
    discovery: 'Discovery',
    market_test: 'Market Test',
    build_and_scale: 'Build & Scale',
};

export const PHASE_COLORS: Record<Phase, string> = {
    discovery: 'text-blue-600',
    market_test: 'text-amber-600',
    build_and_scale: 'text-green-600',
};

export const SECTION_STATUS_ICONS: Record<SectionStatus, string> = {
    not_started: 'circle',
    in_progress: 'circle-dot',
    completed: 'circle-check',
};

export const VERDICT_LABELS: Record<AIFeedback['verdict'], string> = {
    strong: 'Strong',
    promising: 'Promising',
    needs_work: 'Needs Work',
    weak: 'Weak',
    insufficient_data: 'Insufficient Data',
};

export const VERDICT_COLORS: Record<AIFeedback['verdict'], string> = {
    strong: 'bg-green-50 text-green-700 ring-green-600/20',
    promising: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    needs_work: 'bg-amber-50 text-amber-700 ring-amber-600/10',
    weak: 'bg-red-50 text-red-700 ring-red-600/10',
    insufficient_data: 'bg-gray-50 text-gray-600 ring-gray-500/10',
};
