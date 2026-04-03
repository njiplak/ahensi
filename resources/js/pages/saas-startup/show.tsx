import { router } from '@inertiajs/react';
import {
    ArrowRight,
    Circle,
    CircleCheck,
    CircleDot,
    ExternalLink,
    HelpCircle,
    Lightbulb,
    LoaderCircle,
    Pencil,
    Rocket,
    Search,
    ShieldAlert,
    Sparkles,
    ThumbsUp,
    Wrench,
    XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import AppLayout from '@/layouts/app-layout';
import { FormResponse } from '@/lib/constant';
import { edit, index } from '@/routes/backoffice/saas-startup';
import { show as showLead } from '@/routes/backoffice/lead';
import type {
    AIFeedback,
    SaasStartup,
    SaasStartupSection,
    SectionConfig,
    SectionKey,
    Phase,
    SectionStatus,
} from '@/types/saas-startup';
import {
    STATUS_COLORS,
    STATUS_LABELS,
    PHASE_LABELS,
    PHASE_COLORS,
    VERDICT_COLORS,
    VERDICT_LABELS,
} from '@/types/saas-startup';
import SectionForm from './partials/section-form';

type Props = {
    startup: SaasStartup & { completion: number; phase: Phase };
    sectionConfig: SectionConfig[];
};

const PHASE_ORDER: Phase[] = ['discovery', 'market_test', 'build_and_scale'];

const PhaseIcon = ({ phase }: { phase: Phase }) => {
    switch (phase) {
        case 'discovery':
            return <Search className="size-3.5" />;
        case 'market_test':
            return <Rocket className="size-3.5" />;
        case 'build_and_scale':
            return <Wrench className="size-3.5" />;
    }
};

const StatusIcon = ({ status }: { status: SectionStatus }) => {
    switch (status) {
        case 'not_started':
            return <Circle className="size-4 text-gray-300" />;
        case 'in_progress':
            return <CircleDot className="size-4 text-blue-500" />;
        case 'completed':
            return <CircleCheck className="size-4 text-green-500" />;
    }
};

export default function SaasStartupShow({ startup, sectionConfig }: Props) {
    const [activeSection, setActiveSection] = useState<SectionKey>(
        startup.current_section ?? 'idea',
    );
    const [analyzingOverall, setAnalyzingOverall] = useState(false);
    const [overallFeedback, setOverallFeedback] = useState<AIFeedback | null>(startup.overall_feedback);
    const [overallAnalyzedAt, setOverallAnalyzedAt] = useState<string | null>(startup.analyzed_at);

    const handleAnalyzeOverall = async () => {
        setAnalyzingOverall(true);
        try {
            const response = await window.fetch(`/backoffice/saas-startup/${startup.id}/analyze-overall`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(
                        document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
                    ),
                    'Accept': 'application/json',
                },
            });
            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Analysis failed');
            }
            const result = await response.json();
            setOverallFeedback(result.feedback);
            setOverallAnalyzedAt(result.analyzed_at);
            toast.success('Overall AI analysis complete');
        } catch (err: any) {
            toast.error(err.message || 'Failed to analyze');
        } finally {
            setAnalyzingOverall(false);
        }
    };

    const sectionsMap = new Map<string, SaasStartupSection>();
    for (const s of startup.sections ?? []) {
        sectionsMap.set(s.section, s);
    }

    const activeConfig = sectionConfig.find((c) => c.key === activeSection);
    const activeSectionData = sectionsMap.get(activeSection);

    const grouped = PHASE_ORDER.map((phase) => ({
        phase,
        sections: sectionConfig.filter((c) => c.phase === phase),
    }));

    const totalSections = sectionConfig.length;
    const completedSections = (startup.sections ?? []).filter(
        (s) => s.status === 'completed',
    ).length;
    const completion = totalSections > 0 ? Math.round((completedSections / totalSections) * 100) : 0;

    return (
        <div className="flex flex-col gap-4">
            {/* Header */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2">
                        <h1 className="text-xl font-semibold">{startup.name}</h1>
                        <span
                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_COLORS[startup.status]}`}
                        >
                            {STATUS_LABELS[startup.status]}
                        </span>
                    </div>
                    {startup.description && (
                        <p className="text-sm text-muted-foreground">{startup.description}</p>
                    )}
                    {startup.lead && (
                        <button
                            onClick={() => router.visit(showLead(startup.lead!.id).url)}
                            className="inline-flex items-center gap-1 text-xs text-blue-600 hover:underline"
                        >
                            <ExternalLink className="size-3" />
                            Lead: {startup.lead.code} — {startup.lead.company_name}
                        </button>
                    )}
                </div>
                <div className="flex items-center gap-2">
                    <Button variant="outline" size="sm" onClick={() => router.visit(index().url)}>
                        Back
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => router.visit(edit(startup.id).url)}>
                        <Pencil className="size-3.5" />
                        Edit
                    </Button>
                    {!startup.lead_id && (
                        <Button
                            size="sm"
                            onClick={() =>
                                router.post(
                                    `/backoffice/saas-startup/${startup.id}/convert-to-lead`,
                                    {},
                                    FormResponse,
                                )
                            }
                        >
                            <ArrowRight className="size-3.5" />
                            Convert to Lead
                        </Button>
                    )}
                </div>
            </div>

            {/* Progress bar */}
            <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">
                        Overall Progress
                    </span>
                    <div className="flex items-center gap-3">
                        <span className="text-muted-foreground">
                            {completedSections} of {totalSections} sections completed
                        </span>
                        <Button
                            variant="outline"
                            size="sm"
                            disabled={analyzingOverall || completedSections === 0}
                            onClick={handleAnalyzeOverall}
                        >
                            {analyzingOverall ? (
                                <LoaderCircle className="size-3.5 animate-spin" />
                            ) : (
                                <Sparkles className="size-3.5" />
                            )}
                            {analyzingOverall ? 'Scoring...' : 'Score This Idea'}
                        </Button>
                    </div>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                        className="h-full rounded-full bg-gradient-to-r from-blue-500 to-green-500 transition-all duration-500"
                        style={{ width: `${completion}%` }}
                    />
                </div>
                <div className="mt-2 flex gap-4 text-xs text-muted-foreground">
                    {PHASE_ORDER.map((phase) => {
                        const phaseSections = sectionConfig.filter((c) => c.phase === phase);
                        const phaseComplete = phaseSections.filter(
                            (c) => sectionsMap.get(c.key)?.status === 'completed',
                        ).length;
                        return (
                            <span key={phase} className="flex items-center gap-1">
                                <PhaseIcon phase={phase} />
                                {PHASE_LABELS[phase]}: {phaseComplete}/{phaseSections.length}
                            </span>
                        );
                    })}
                </div>
            </div>

            {/* Overall AI Analysis */}
            {overallFeedback && (
                <div className="rounded-xl border border-purple-200 bg-purple-50/30 p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <Sparkles className="size-5 text-purple-600" />
                            <h2 className="text-base font-semibold text-purple-900">Overall AI Assessment</h2>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ring-1 ring-inset ${VERDICT_COLORS[overallFeedback.verdict]}`}>
                                {VERDICT_LABELS[overallFeedback.verdict]}
                            </span>
                            <span className={`text-3xl font-bold ${
                                overallFeedback.score >= 8 ? 'text-green-600' :
                                overallFeedback.score >= 6 ? 'text-blue-600' :
                                overallFeedback.score >= 4 ? 'text-amber-600' :
                                'text-red-600'
                            }`}>{overallFeedback.score}</span>
                            <span className="text-sm text-muted-foreground">/10</span>
                        </div>
                    </div>

                    <p className="mt-3 text-sm text-purple-900">{overallFeedback.summary}</p>

                    <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                        {overallFeedback.strengths.length > 0 && (
                            <div>
                                <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-green-700">
                                    <ThumbsUp className="size-3" /> Strengths
                                </div>
                                <ul className="space-y-1">
                                    {overallFeedback.strengths.map((s, i) => (
                                        <li key={i} className="text-sm text-green-800">+ {s}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {overallFeedback.weaknesses.length > 0 && (
                            <div>
                                <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-red-700">
                                    <XCircle className="size-3" /> Weaknesses
                                </div>
                                <ul className="space-y-1">
                                    {overallFeedback.weaknesses.map((w, i) => (
                                        <li key={i} className="text-sm text-red-800">- {w}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {overallFeedback.gaps.length > 0 && (
                            <div>
                                <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-amber-700">
                                    <ShieldAlert className="size-3" /> Gaps
                                </div>
                                <ul className="space-y-1">
                                    {overallFeedback.gaps.map((g, i) => (
                                        <li key={i} className="text-sm text-amber-800">! {g}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        {overallFeedback.questions.length > 0 && (
                            <div>
                                <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-blue-700">
                                    <HelpCircle className="size-3" /> Ask in Next Call
                                </div>
                                <ul className="space-y-1">
                                    {overallFeedback.questions.map((q, i) => (
                                        <li key={i} className="text-sm text-blue-800">? {q}</li>
                                    ))}
                                </ul>
                            </div>
                        )}
                    </div>

                    {overallFeedback.suggestions.length > 0 && (
                        <div className="mt-4">
                            <div className="mb-1.5 flex items-center gap-1 text-xs font-medium text-purple-700">
                                <Lightbulb className="size-3" /> Suggestions
                            </div>
                            <ul className="space-y-1">
                                {overallFeedback.suggestions.map((s, i) => (
                                    <li key={i} className="text-sm text-purple-800">{s}</li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {overallAnalyzedAt && (
                        <p className="mt-3 text-xs text-muted-foreground">
                            Last analyzed {new Date(overallAnalyzedAt).toLocaleDateString('en-GB', {
                                day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                            })}
                        </p>
                    )}
                </div>
            )}

            {/* Two-column layout */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-[280px_1fr]">
                {/* Left sidebar — section navigation */}
                <div className="rounded-xl border border-border bg-card shadow-sm">
                    <div className="space-y-1 p-3">
                        {grouped.map(({ phase, sections }) => (
                            <div key={phase}>
                                <div className={`mb-1 flex items-center gap-1.5 px-2 py-1.5 text-xs font-semibold uppercase tracking-wider ${PHASE_COLORS[phase]}`}>
                                    <PhaseIcon phase={phase} />
                                    {PHASE_LABELS[phase]}
                                </div>
                                {sections.map((config) => {
                                    const sectionData = sectionsMap.get(config.key);
                                    const isActive = activeSection === config.key;

                                    return (
                                        <button
                                            key={config.key}
                                            onClick={() => setActiveSection(config.key)}
                                            className={`flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors ${
                                                isActive
                                                    ? 'bg-accent font-medium text-accent-foreground'
                                                    : 'text-muted-foreground hover:bg-accent/50 hover:text-foreground'
                                            }`}
                                        >
                                            <StatusIcon status={sectionData?.status ?? 'not_started'} />
                                            <span className="truncate">{config.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        ))}
                    </div>
                </div>

                {/* Right content — active section form */}
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                    {activeConfig && activeSectionData ? (
                        <SectionForm
                            key={activeSection}
                            startupId={startup.id}
                            config={activeConfig}
                            section={activeSectionData}
                        />
                    ) : (
                        <div className="flex h-64 items-center justify-center text-sm text-muted-foreground">
                            Select a section to start filling in.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

SaasStartupShow.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
