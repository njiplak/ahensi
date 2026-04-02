import { Label } from '@/components/ui/label';
import type { LeadScore } from '@/types/lead';

function scoreColor(score: number): string {
    if (score >= 70) return 'text-green-600';
    if (score >= 40) return 'text-orange-600';
    return 'text-red-600';
}

function scoreBg(score: number): string {
    if (score >= 70) return 'bg-green-500';
    if (score >= 40) return 'bg-orange-500';
    return 'bg-red-500';
}

type Props = {
    leadScore: LeadScore;
};

export default function LeadScoreCard({ leadScore }: Props) {
    const factors = [
        { label: 'Estimated Value', value: leadScore.estimated_value, weight: '25%' },
        { label: 'Data Completeness', value: leadScore.data_completeness, weight: '20%' },
        { label: 'Source Quality', value: leadScore.source_quality, weight: '20%' },
        { label: 'Engagement', value: leadScore.engagement, weight: '20%' },
        { label: 'Recency', value: leadScore.recency, weight: '15%' },
    ];

    return (
        <div className="border-t pt-4">
            <Label className="mb-3 block text-sm font-semibold">Lead Score</Label>
            <div className="flex items-center gap-4">
                <div className={`text-3xl font-bold tabular-nums ${scoreColor(leadScore.score)}`}>
                    {leadScore.score}
                </div>
                <div className="flex-1 space-y-1.5">
                    {factors.map((f) => (
                        <div key={f.label} className="flex items-center gap-2 text-xs">
                            <span className="w-32 text-muted-foreground">{f.label} ({f.weight})</span>
                            <div className="h-1.5 flex-1 rounded-full bg-muted">
                                <div className={`h-full rounded-full ${scoreBg(f.value)}`} style={{ width: `${f.value}%` }} />
                            </div>
                            <span className="w-8 text-right tabular-nums">{f.value}</span>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}
