import { useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    CheckCircle2,
    HelpCircle,
    Lightbulb,
    LoaderCircle,
    Save,
    ShieldAlert,
    Sparkles,
    ThumbsUp,
    XCircle,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { FormResponse } from '@/lib/constant';
import { updateSection } from '@/routes/backoffice/saas-startup';
import type { AIFeedback, SaasStartupSection, SectionConfig, SectionStatus } from '@/types/saas-startup';
import { VERDICT_COLORS, VERDICT_LABELS } from '@/types/saas-startup';

type Props = {
    startupId: number;
    config: SectionConfig;
    section: SaasStartupSection;
    onSaved?: () => void;
};

function ScoreBadge({ score }: { score: number }) {
    const color =
        score >= 8 ? 'text-green-600' :
        score >= 6 ? 'text-blue-600' :
        score >= 4 ? 'text-amber-600' :
        'text-red-600';

    return (
        <span className={`text-2xl font-bold ${color}`}>{score}</span>
    );
}

function FeedbackPanel({ feedback, analyzedAt }: { feedback: AIFeedback; analyzedAt: string | null }) {
    return (
        <div className="space-y-4 rounded-lg border border-purple-100 bg-purple-50/30 p-4">
            <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Sparkles className="size-4 text-purple-600" />
                    <span className="text-sm font-semibold text-purple-900">AI Analysis</span>
                </div>
                <div className="flex items-center gap-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${VERDICT_COLORS[feedback.verdict]}`}>
                        {VERDICT_LABELS[feedback.verdict]}
                    </span>
                    <ScoreBadge score={feedback.score} />
                    <span className="text-xs text-muted-foreground">/10</span>
                </div>
            </div>

            <p className="text-sm text-purple-900">{feedback.summary}</p>

            {feedback.strengths.length > 0 && (
                <div>
                    <div className="mb-1 flex items-center gap-1 text-xs font-medium text-green-700">
                        <ThumbsUp className="size-3" /> Strengths
                    </div>
                    <ul className="space-y-1">
                        {feedback.strengths.map((s, i) => (
                            <li key={i} className="text-sm text-green-800">+ {s}</li>
                        ))}
                    </ul>
                </div>
            )}

            {feedback.weaknesses.length > 0 && (
                <div>
                    <div className="mb-1 flex items-center gap-1 text-xs font-medium text-red-700">
                        <XCircle className="size-3" /> Weaknesses
                    </div>
                    <ul className="space-y-1">
                        {feedback.weaknesses.map((w, i) => (
                            <li key={i} className="text-sm text-red-800">- {w}</li>
                        ))}
                    </ul>
                </div>
            )}

            {feedback.gaps.length > 0 && (
                <div>
                    <div className="mb-1 flex items-center gap-1 text-xs font-medium text-amber-700">
                        <ShieldAlert className="size-3" /> Gaps
                    </div>
                    <ul className="space-y-1">
                        {feedback.gaps.map((g, i) => (
                            <li key={i} className="text-sm text-amber-800">! {g}</li>
                        ))}
                    </ul>
                </div>
            )}

            {feedback.questions.length > 0 && (
                <div>
                    <div className="mb-1 flex items-center gap-1 text-xs font-medium text-blue-700">
                        <HelpCircle className="size-3" /> Questions to Ask
                    </div>
                    <ul className="space-y-1">
                        {feedback.questions.map((q, i) => (
                            <li key={i} className="text-sm text-blue-800">? {q}</li>
                        ))}
                    </ul>
                </div>
            )}

            {feedback.suggestions.length > 0 && (
                <div>
                    <div className="mb-1 flex items-center gap-1 text-xs font-medium text-purple-700">
                        <Lightbulb className="size-3" /> Suggestions
                    </div>
                    <ul className="space-y-1">
                        {feedback.suggestions.map((s, i) => (
                            <li key={i} className="text-sm text-purple-800">{s}</li>
                        ))}
                    </ul>
                </div>
            )}

            {analyzedAt && (
                <p className="text-xs text-muted-foreground">
                    Analyzed {new Date(analyzedAt).toLocaleDateString('en-GB', {
                        day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
                    })}
                </p>
            )}
        </div>
    );
}

export default function SectionForm({ startupId, config, section, onSaved }: Props) {
    const initialContent: Record<string, string> = {};
    for (const field of config.fields) {
        initialContent[field.key] = section.content?.[field.key] ?? '';
    }

    const { data, setData, put, errors, processing } = useForm<{
        section: string;
        content: Record<string, string>;
        status: SectionStatus;
    }>({
        section: config.key,
        content: initialContent,
        status: section.status,
    });

    const [analyzing, setAnalyzing] = useState(false);
    const [feedback, setFeedback] = useState<AIFeedback | null>(section.feedback);
    const [analyzedAt, setAnalyzedAt] = useState<string | null>(section.analyzed_at);

    useEffect(() => {
        const newContent: Record<string, string> = {};
        for (const field of config.fields) {
            newContent[field.key] = section.content?.[field.key] ?? '';
        }
        setData((prev) => ({
            ...prev,
            section: config.key,
            content: newContent,
            status: section.status,
        }));
        setFeedback(section.feedback);
        setAnalyzedAt(section.analyzed_at);
    }, [config.key, section]);

    const setField = (key: string, value: string) => {
        setData('content', { ...data.content, [key]: value });
    };

    const handleSave = (markAs: SectionStatus) => {
        setData('status', markAs);
        put(updateSection(startupId).url, {
            ...FormResponse,
            data: { ...data, status: markAs },
            preserveScroll: true,
            onSuccess: () => onSaved?.(),
        } as any);
    };

    const handleAnalyze = async () => {
        setAnalyzing(true);
        try {
            const response = await window.fetch(`/backoffice/saas-startup/${startupId}/analyze-section`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-XSRF-TOKEN': decodeURIComponent(
                        document.cookie.match(/XSRF-TOKEN=([^;]+)/)?.[1] ?? '',
                    ),
                    'Accept': 'application/json',
                },
                body: JSON.stringify({ section: config.key }),
            });

            if (!response.ok) {
                const err = await response.json();
                throw new Error(err.error || 'Analysis failed');
            }

            const result = await response.json();
            setFeedback(result.feedback);
            setAnalyzedAt(result.analyzed_at);
            toast.success('AI analysis complete');
        } catch (err: any) {
            toast.error(err.message || 'Failed to analyze section');
        } finally {
            setAnalyzing(false);
        }
    };

    const hasContent = Object.values(data.content).some((v) => v !== '');

    return (
        <div className="flex flex-col gap-6">
            {/* Section header */}
            <div className="flex items-start justify-between">
                <div>
                    <h2 className="text-lg font-semibold">{config.label}</h2>
                    <p className="text-sm text-muted-foreground">{config.description}</p>
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={analyzing || !hasContent}
                    onClick={handleAnalyze}
                    className="shrink-0"
                >
                    {analyzing ? (
                        <LoaderCircle className="size-3.5 animate-spin" />
                    ) : (
                        <Sparkles className="size-3.5" />
                    )}
                    {analyzing ? 'Analyzing...' : 'AI Review'}
                </Button>
            </div>

            {/* Why this matters */}
            <div className="rounded-lg border border-blue-100 bg-blue-50/50 p-4">
                <p className="text-xs font-medium text-blue-800">Why this matters</p>
                <p className="mt-1 text-sm text-blue-700">{config.why}</p>
            </div>

            {/* AI Feedback (if available) */}
            {feedback && <FeedbackPanel feedback={feedback} analyzedAt={analyzedAt} />}

            {/* Fields */}
            <div className="space-y-4">
                {config.fields.map((field) => (
                    <div key={field.key} className="flex flex-col gap-1.5">
                        <Label>{field.label}</Label>
                        {field.type === 'text' && (
                            <Input
                                value={data.content[field.key] ?? ''}
                                onChange={(e) => setField(field.key, e.target.value)}
                                placeholder={field.placeholder}
                            />
                        )}
                        {field.type === 'textarea' && (
                            <Textarea
                                rows={4}
                                value={data.content[field.key] ?? ''}
                                onChange={(e) => setField(field.key, e.target.value)}
                                placeholder={field.placeholder}
                            />
                        )}
                        {field.type === 'select' && field.options && (
                            <Select
                                value={data.content[field.key] ?? ''}
                                onValueChange={(v) => setField(field.key, v)}
                            >
                                <SelectTrigger>
                                    <SelectValue placeholder={field.placeholder} />
                                </SelectTrigger>
                                <SelectContent>
                                    {field.options.map((opt) => (
                                        <SelectItem key={opt.value} value={opt.value}>
                                            {opt.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        )}
                        <InputError message={(errors as any)?.[`content.${field.key}`]} />
                    </div>
                ))}
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={processing || !hasContent}
                        onClick={() => handleSave('in_progress')}
                    >
                        {processing && <LoaderCircle className="size-3.5 animate-spin" />}
                        <Save className="size-3.5" />
                        Save Draft
                    </Button>
                    <Button
                        type="button"
                        size="sm"
                        disabled={processing || !hasContent}
                        onClick={() => handleSave('completed')}
                    >
                        {processing && <LoaderCircle className="size-3.5 animate-spin" />}
                        <CheckCircle2 className="size-3.5" />
                        Mark Complete
                    </Button>
                </div>

                {section.status === 'completed' && section.completed_at && (
                    <p className="text-xs text-muted-foreground">
                        Completed {new Date(section.completed_at).toLocaleDateString('en-GB', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric',
                        })}
                    </p>
                )}
            </div>
        </div>
    );
}
