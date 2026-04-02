import {
    CalendarClock,
    Check,
    Loader2,
    Mail,
    Phone,
    Plus,
    Send,
    Trash2,
    Users,
    X,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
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
import { jsonHeaders } from '@/lib/csrf';
import type { FollowUpType, LeadFollowUp } from '@/types/lead';
import { FOLLOW_UP_TYPE_LABELS } from '@/types/lead';

type Props = {
    leadId: number;
    users: { id: number; name: string }[];
};

const typeIcons: Record<FollowUpType, typeof Phone> = {
    call: Phone,
    email: Mail,
    meeting: Users,
    send_proposal: Send,
    other: CalendarClock,
};

const typeColors: Record<FollowUpType, string> = {
    call: 'text-green-600 bg-green-100',
    email: 'text-purple-600 bg-purple-100',
    meeting: 'text-orange-600 bg-orange-100',
    send_proposal: 'text-blue-600 bg-blue-100',
    other: 'text-gray-600 bg-gray-100',
};

function isOverdue(followUp: LeadFollowUp): boolean {
    return !followUp.completed_at && new Date(followUp.due_date) < new Date(new Date().toDateString());
}

function isDueToday(followUp: LeadFollowUp): boolean {
    const today = new Date().toISOString().slice(0, 10);
    return !followUp.completed_at && followUp.due_date.slice(0, 10) === today;
}

export default function LeadFollowUps({ leadId, users }: Props) {
    const [items, setItems] = useState<LeadFollowUp[]>([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [form, setForm] = useState({
        type: 'call' as FollowUpType,
        note: '',
        due_date: new Date().toISOString().slice(0, 10),
        assigned_to: '',
    });

    const fetchItems = useCallback(async () => {
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/follow-up/fetch`);
            const json = await res.json();
            setItems(json.items ?? []);
        } finally {
            setLoading(false);
        }
    }, [leadId]);

    useEffect(() => {
        fetchItems();
    }, [fetchItems]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.assigned_to || !form.due_date) return;
        setSubmitting(true);
        try {
            const res = await fetch(`/backoffice/lead/${leadId}/follow-up`, {
                method: 'POST',
                headers: jsonHeaders(),
                body: JSON.stringify(form),
            });
            if (!res.ok) {
                const json = await res.json().catch(() => ({}));
                toast.error(json.message ?? 'Failed to create follow-up.');
                return;
            }
            toast.success('Follow-up created.');
            setShowForm(false);
            setForm({ type: 'call', note: '', due_date: new Date().toISOString().slice(0, 10), assigned_to: '' });
            fetchItems();
        } finally {
            setSubmitting(false);
        }
    };

    const handleToggle = async (id: number) => {
        const res = await fetch(`/backoffice/lead/${leadId}/follow-up/${id}/toggle`, {
            method: 'PATCH',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            fetchItems();
        } else {
            toast.error('Failed to update follow-up.');
        }
    };

    const handleDelete = async (id: number) => {
        const res = await fetch(`/backoffice/lead/${leadId}/follow-up/${id}`, {
            method: 'DELETE',
            headers: jsonHeaders(),
        });
        if (res.ok) {
            toast.success('Follow-up deleted.');
            fetchItems();
        } else {
            toast.error('Failed to delete follow-up.');
        }
    };

    const overdueCount = items.filter(isOverdue).length;
    const pendingCount = items.filter((f) => !f.completed_at).length;

    return (
        <div className="border-t pt-4">
            <div className="mb-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <Label className="text-sm font-semibold">Follow-ups</Label>
                    {pendingCount > 0 && (
                        <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                            {pendingCount} pending
                        </span>
                    )}
                    {overdueCount > 0 && (
                        <span className="inline-flex items-center rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700 ring-1 ring-inset ring-red-700/10">
                            {overdueCount} overdue
                        </span>
                    )}
                </div>
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setShowForm(!showForm)}
                >
                    {showForm ? <X className="size-4" /> : <Plus className="size-4" />}
                    {showForm ? 'Cancel' : 'Add'}
                </Button>
            </div>

            {showForm && (
                <form onSubmit={handleSubmit} className="mb-4 space-y-3 rounded-lg border bg-muted/30 p-3">
                    <div className="grid grid-cols-2 gap-3">
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Type</Label>
                            <Select
                                value={form.type}
                                onValueChange={(v) => setForm({ ...form, type: v as FollowUpType })}
                            >
                                <SelectTrigger className="h-8 text-xs">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {(Object.entries(FOLLOW_UP_TYPE_LABELS) as [FollowUpType, string][]).map(([key, label]) => (
                                        <SelectItem key={key} value={key}>{label}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="flex flex-col gap-1">
                            <Label className="text-xs">Due Date</Label>
                            <Input
                                type="date"
                                className="h-8 text-xs"
                                value={form.due_date}
                                onChange={(e) => setForm({ ...form, due_date: e.target.value })}
                            />
                        </div>
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Assign To</Label>
                        <Select
                            value={form.assigned_to}
                            onValueChange={(v) => setForm({ ...form, assigned_to: v })}
                        >
                            <SelectTrigger className="h-8 text-xs">
                                <SelectValue placeholder="Select person" />
                            </SelectTrigger>
                            <SelectContent>
                                {users.map((u) => (
                                    <SelectItem key={u.id} value={String(u.id)}>{u.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="flex flex-col gap-1">
                        <Label className="text-xs">Note</Label>
                        <Input
                            className="h-8 text-xs"
                            value={form.note}
                            onChange={(e) => setForm({ ...form, note: e.target.value })}
                            placeholder="Optional note..."
                        />
                    </div>
                    <Button type="submit" size="sm" disabled={submitting || !form.assigned_to}>
                        {submitting && <Loader2 className="size-4 animate-spin" />}
                        Create Follow-up
                    </Button>
                </form>
            )}

            {loading ? (
                <div className="flex items-center justify-center py-4">
                    <Loader2 className="size-5 animate-spin text-muted-foreground" />
                </div>
            ) : items.length === 0 ? (
                <p className="py-4 text-center text-sm text-muted-foreground">No follow-ups yet.</p>
            ) : (
                <div className="space-y-1.5">
                    {items.map((item) => {
                        const Icon = typeIcons[item.type] ?? CalendarClock;
                        const colors = typeColors[item.type] ?? typeColors.other;
                        const overdue = isOverdue(item);
                        const dueToday = isDueToday(item);
                        const completed = !!item.completed_at;

                        return (
                            <div
                                key={item.id}
                                className={`group flex items-start gap-2.5 rounded-md border px-3 py-2 transition-colors ${
                                    completed
                                        ? 'border-border/50 bg-muted/20 opacity-60'
                                        : overdue
                                          ? 'border-red-200 bg-red-50/50'
                                          : dueToday
                                            ? 'border-orange-200 bg-orange-50/50'
                                            : 'border-border bg-card'
                                }`}
                            >
                                <button
                                    type="button"
                                    onClick={() => handleToggle(item.id)}
                                    className={`mt-0.5 flex size-5 shrink-0 items-center justify-center rounded border transition-colors ${
                                        completed
                                            ? 'border-green-500 bg-green-500 text-white'
                                            : 'border-border hover:border-green-500'
                                    }`}
                                >
                                    {completed && <Check className="size-3" />}
                                </button>

                                <div className={`flex size-6 shrink-0 items-center justify-center rounded-full ${colors}`}>
                                    <Icon className="size-3" />
                                </div>

                                <div className="min-w-0 flex-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className={`text-xs font-medium ${completed ? 'line-through' : ''}`}>
                                            {FOLLOW_UP_TYPE_LABELS[item.type]}
                                        </span>
                                        <span className={`text-xs ${overdue ? 'font-medium text-red-600' : dueToday ? 'font-medium text-orange-600' : 'text-muted-foreground'}`}>
                                            {overdue ? 'Overdue' : dueToday ? 'Today' : item.due_date.slice(0, 10)}
                                        </span>
                                        {item.assignee && (
                                            <span className="text-xs text-muted-foreground">
                                                · {item.assignee.name}
                                            </span>
                                        )}
                                    </div>
                                    {item.note && (
                                        <p className={`mt-0.5 text-xs ${completed ? 'line-through text-muted-foreground' : 'text-muted-foreground'}`}>
                                            {item.note}
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="button"
                                    onClick={() => handleDelete(item.id)}
                                    className="shrink-0 opacity-0 transition-opacity group-hover:opacity-100"
                                >
                                    <Trash2 className="size-3.5 text-muted-foreground hover:text-destructive" />
                                </button>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
