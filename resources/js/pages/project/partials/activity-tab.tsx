import { CheckCircle2, Clock, FileText, LoaderCircle, MessageSquare, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';

import type { Project } from '@/types/project';

type Activity = {
    id: number;
    type: string;
    description: string;
    user_name: string;
    metadata: Record<string, unknown> | null;
    created_at: string;
};

const typeConfig: Record<string, { icon: typeof Clock; color: string }> = {
    task_created: { icon: Plus, color: 'text-green-600 bg-green-50' },
    task_status: { icon: RefreshCw, color: 'text-blue-600 bg-blue-50' },
    task_deleted: { icon: Trash2, color: 'text-red-600 bg-red-50' },
    milestone_status: { icon: CheckCircle2, color: 'text-purple-600 bg-purple-50' },
    comment: { icon: MessageSquare, color: 'text-orange-600 bg-orange-50' },
    file_uploaded: { icon: FileText, color: 'text-cyan-600 bg-cyan-50' },
};

function formatRelativeTime(dateStr: string): string {
    const diffMs = Date.now() - new Date(dateStr).getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);
    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 30) return `${diffDay}d ago`;
    return new Date(dateStr).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

type Props = { project: Project };

export default function ActivityTab({ project }: Props) {
    const [activities, setActivities] = useState<Activity[]>([]);
    const [loading, setLoading] = useState(true);

    const reload = useCallback(async () => {
        setLoading(true);
        const res = await fetch(`/backoffice/project/${project.id}/activity/fetch`);
        if (res.ok) { const json = await res.json(); setActivities(json.items ?? []); }
        setLoading(false);
    }, [project.id]);

    useEffect(() => { reload(); }, [reload]);

    if (loading) {
        return <div className="flex justify-center py-12"><LoaderCircle className="size-5 animate-spin text-muted-foreground" /></div>;
    }

    return (
        <div className="flex flex-col gap-4">
            <div>
                <h2 className="text-lg font-semibold">Activity Feed</h2>
                <p className="text-sm text-muted-foreground">Timeline of project actions and updates</p>
            </div>

            {activities.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-12 text-center">
                    <Clock className="mb-2 size-8 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">No activity yet. Actions will appear here as the team works.</p>
                </div>
            ) : (
                <div className="relative">
                    <div className="absolute left-[19px] top-0 h-full w-px bg-border" />
                    <div className="space-y-4">
                        {activities.map((a) => {
                            const config = typeConfig[a.type] ?? { icon: Clock, color: 'text-gray-600 bg-gray-50' };
                            const Icon = config.icon;
                            return (
                                <div key={a.id} className="relative flex gap-3 pl-1">
                                    <div className={`z-10 flex size-9 shrink-0 items-center justify-center rounded-full ${config.color}`}>
                                        <Icon className="size-4" />
                                    </div>
                                    <div className="min-w-0 flex-1 pt-1">
                                        <p className="text-sm">
                                            <span className="font-medium">{a.user_name}</span>
                                            <span className="ml-1 text-muted-foreground">{a.description}</span>
                                        </p>
                                        <p className="mt-0.5 text-xs text-muted-foreground">{formatRelativeTime(a.created_at)}</p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}
        </div>
    );
}
