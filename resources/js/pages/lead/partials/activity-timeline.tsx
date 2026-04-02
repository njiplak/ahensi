import { usePage } from '@inertiajs/react';
import {
    ArrowRightLeft,
    Calendar,
    Loader2,
    Mail,
    Phone,
    StickyNote,
    Trash2,
    UserRoundCog,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { jsonHeaders } from '@/lib/csrf';
import type { SharedData } from '@/types';
import type { LeadActivity, LeadActivityType } from '@/types/lead-activity';

type Props = {
    leadId: number;
};

const manualTypes: { value: LeadActivityType; label: string }[] = [
    { value: 'note', label: 'Note' },
    { value: 'call', label: 'Call' },
    { value: 'email', label: 'Email' },
    { value: 'meeting', label: 'Meeting' },
];

const typeConfig: Record<LeadActivityType, { icon: typeof StickyNote; color: string; bg: string }> = {
    note: { icon: StickyNote, color: 'text-blue-600', bg: 'bg-blue-100' },
    call: { icon: Phone, color: 'text-green-600', bg: 'bg-green-100' },
    email: { icon: Mail, color: 'text-purple-600', bg: 'bg-purple-100' },
    meeting: { icon: Calendar, color: 'text-orange-600', bg: 'bg-orange-100' },
    status_change: { icon: ArrowRightLeft, color: 'text-gray-500', bg: 'bg-gray-100' },
    assignment_change: { icon: UserRoundCog, color: 'text-gray-500', bg: 'bg-gray-100' },
};

function timeAgo(dateStr: string): string {
    const seconds = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
    if (seconds < 60) return 'just now';
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return `${days}d ago`;
}

const isSystemType = (type: string) => type === 'status_change' || type === 'assignment_change';

export default function ActivityTimeline({ leadId }: Props) {
    const userId = usePage<SharedData>().props.auth.user.id;
    const [activities, setActivities] = useState<LeadActivity[]>([]);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [type, setType] = useState<LeadActivityType>('note');
    const [description, setDescription] = useState('');

    const fetchActivities = useCallback(async () => {
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/activity/fetch`);
            const json = await res.json();
            setActivities(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, [leadId]);

    useEffect(() => {
        fetchActivities();
    }, [fetchActivities]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!description.trim()) return;
        setSubmitting(true);
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/activity`, {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify({ type, description }),
            });
            if (!res.ok) {
                const json = await res.json();
                toast.error(json.message ?? 'Failed to add activity.');
                return;
            }
            setDescription('');
            toast.success('Activity added.');
            fetchActivities();
        } finally {
            setSubmitting(false);
        }
    };

    const handleDelete = async (id: number) => {
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/activity/${id}`, {
                method: 'DELETE',
                headers: jsonHeaders(),
            });
            if (!res.ok) {
                const json = await res.json();
                toast.error(json.message ?? 'Failed to delete activity.');
                return;
            }
            toast.success('Activity deleted.');
            fetchActivities();
        } catch {
            toast.error('Failed to delete activity.');
        }
    };

    return (
        <div className="border-t pt-4">
            <Label className="mb-3 block text-sm font-semibold">Activity Log</Label>

            <form onSubmit={handleSubmit} className="mb-4 space-y-2">
                <div className="flex gap-2">
                    <Select value={type} onValueChange={(v) => setType(v as LeadActivityType)}>
                        <SelectTrigger className="w-32">
                            <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                            {manualTypes.map((t) => (
                                <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                    <div className="flex-1">
                        <Textarea
                            rows={1}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Add a note, log a call..."
                            onKeyDown={(e) => {
                                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                                    e.preventDefault();
                                    handleSubmit(e);
                                }
                            }}
                        />
                    </div>
                    <Button type="submit" size="sm" disabled={submitting || !description.trim()}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        Add
                    </Button>
                </div>
            </form>

            {loading ? (
                <div className="flex items-center justify-center py-4">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
            ) : activities.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No activities yet.</p>
            ) : (
                <div className="relative space-y-0">
                    <div className="absolute top-0 bottom-0 left-4 w-px bg-border" />
                    {activities.map((activity) => {
                        const config = typeConfig[activity.type];
                        const Icon = config.icon;
                        const system = isSystemType(activity.type);
                        const canDelete = !system && activity.user_id === userId;

                        return (
                            <div key={activity.id} className="group relative flex gap-3 py-2 pl-1">
                                <div className={`relative z-10 flex size-7 shrink-0 items-center justify-center rounded-full ${config.bg}`}>
                                    <Icon className={`size-3.5 ${config.color}`} />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-2">
                                        <span className={`text-xs font-medium ${system ? 'text-muted-foreground' : ''}`}>
                                            {activity.user?.name ?? 'System'}
                                        </span>
                                        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-[10px] font-medium ring-1 ring-inset ${system ? 'bg-gray-50 text-gray-500 ring-gray-300/50' : 'bg-primary/5 text-primary/70 ring-primary/20'}`}>
                                            {activity.type.replace('_', ' ')}
                                        </span>
                                        <span className="text-xs text-muted-foreground">{timeAgo(activity.created_at)}</span>
                                        {canDelete && (
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(activity.id)}
                                                className="ml-auto opacity-0 transition-opacity group-hover:opacity-100"
                                            >
                                                <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                                            </button>
                                        )}
                                    </div>
                                    <p className={`mt-0.5 text-sm ${system ? 'text-muted-foreground italic' : ''}`}>
                                        {activity.description}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
