import { Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    CheckCircle2,
    Clock,
    ExternalLink,
    FileText,
    Globe,
    Key,
    Link2,
    LoaderCircle,
    MessageSquare,
    Package,
    RotateCcw,
    Send,
    Server,
    ThumbsUp,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import PortalLayout from '@/layouts/portal-layout';
import type { ClientComment, PortalClient, PortalMilestone } from '@/types/portal';

const statusColors: Record<string, string> = {
    pending: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    in_progress: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    in_review: 'bg-purple-50 text-purple-700 ring-purple-600/20',
    approved: 'bg-green-50 text-green-700 ring-green-600/20',
    revision_requested: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    completed: 'bg-green-50 text-green-700 ring-green-600/20',
};

const projectStatusColors: Record<string, string> = {
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    on_hold: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-700/10',
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatRelativeTime(dateStr: string): string {
    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMin / 60);
    const diffDay = Math.floor(diffHr / 24);

    if (diffMin < 1) return 'just now';
    if (diffMin < 60) return `${diffMin}m ago`;
    if (diffHr < 24) return `${diffHr}h ago`;
    if (diffDay < 7) return `${diffDay}d ago`;
    return formatDate(dateStr);
}

type PortalProjectDetail = {
    id: number;
    code: string;
    name: string;
    description: string | null;
    status: string;
    start_date: string | null;
    due_date: string | null;
    total_tasks: number;
    done_tasks: number;
    progress_percent: number;
    signed_off_at: string | null;
    signed_off_by: string | null;
};

type Props = {
    client: PortalClient;
    token: string;
    project: PortalProjectDetail;
    milestones: PortalMilestone[];
};

function ApprovalActions({ milestone, token }: { milestone: PortalMilestone; token: string }) {
    const [showRevisionForm, setShowRevisionForm] = useState(false);
    const { data, setData, post, processing, reset } = useForm({ body: '' });
    const [approving, setApproving] = useState(false);

    if (milestone.status === 'approved') {
        return (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2">
                <CheckCircle2 className="size-4 text-green-600" />
                <span className="text-sm font-medium text-green-700">
                    Approved{milestone.approved_by ? ` by ${milestone.approved_by}` : ''}
                </span>
                {milestone.approved_at && (
                    <span className="text-xs text-green-600">
                        {formatDate(milestone.approved_at)}
                    </span>
                )}
            </div>
        );
    }

    if (milestone.status === 'revision_requested') {
        return (
            <div className="mt-3 flex items-center gap-2 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2">
                <RotateCcw className="size-4 text-orange-600" />
                <span className="text-sm font-medium text-orange-700">Revision requested</span>
                <span className="text-xs text-orange-600">— waiting for the team to address your feedback</span>
            </div>
        );
    }

    if (milestone.status !== 'in_review') {
        return null;
    }

    const handleApprove = () => {
        setApproving(true);
        router.post(`/portal/${token}/milestone/${milestone.id}/approve`, {}, {
            preserveScroll: true,
            onSuccess: () => toast.success('Milestone approved.'),
            onError: () => toast.error('Failed to approve.'),
            onFinish: () => setApproving(false),
        });
    };

    const handleRevision = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.body.trim()) return;
        post(`/portal/${token}/milestone/${milestone.id}/request-revision`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Revision requested.');
                reset('body');
                setShowRevisionForm(false);
            },
            onError: () => toast.error('Failed to submit.'),
        });
    };

    return (
        <div className="mt-3 space-y-3">
            <div className="rounded-lg border border-purple-200 bg-purple-50 px-3 py-2">
                <p className="text-sm font-medium text-purple-700">This milestone is ready for your review.</p>
            </div>
            <div className="flex items-center gap-2">
                <Button size="sm" onClick={handleApprove} disabled={approving} className="bg-green-600 hover:bg-green-700">
                    {approving ? <LoaderCircle className="size-4 animate-spin" /> : <ThumbsUp className="size-4" />}
                    Approve
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowRevisionForm(!showRevisionForm)}>
                    <RotateCcw className="size-4" />
                    Request Revision
                </Button>
            </div>
            {showRevisionForm && (
                <form onSubmit={handleRevision} className="flex gap-2">
                    <Textarea
                        rows={2}
                        value={data.body}
                        onChange={(e) => setData('body', e.target.value)}
                        placeholder="Describe what needs to be revised..."
                        className="min-h-[60px] resize-none text-sm"
                    />
                    <Button type="submit" size="sm" disabled={processing || !data.body.trim()} className="shrink-0 self-end">
                        {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
                    </Button>
                </form>
            )}
        </div>
    );
}

function CommentSection({ milestoneId, comments, token }: { milestoneId: number; comments: ClientComment[]; token: string }) {
    const { data, setData, post, processing, reset } = useForm({ body: '' });
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const onSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!data.body.trim()) return;

        post(`/portal/${token}/milestone/${milestoneId}/comment`, {
            preserveScroll: true,
            onSuccess: () => {
                reset('body');
                toast.success('Feedback sent.');
            },
            onError: () => toast.error('Failed to send feedback.'),
        });
    };

    return (
        <div className="mt-4 border-t pt-4">
            <h4 className="mb-3 flex items-center gap-1.5 text-sm font-medium text-muted-foreground">
                <MessageSquare className="size-3.5" />
                Feedback ({comments.length})
            </h4>

            {comments.length > 0 && (
                <div className="mb-4 space-y-3">
                    {comments.map((c) => (
                        <div key={c.id} className="rounded-lg bg-muted/50 px-3 py-2.5">
                            <div className="flex items-center justify-between">
                                <span className="text-xs font-medium">{c.client?.name ?? 'Client'}</span>
                                <span className="text-xs text-muted-foreground">{formatRelativeTime(c.created_at)}</span>
                            </div>
                            <p className="mt-1 text-sm whitespace-pre-wrap">{c.body}</p>
                        </div>
                    ))}
                </div>
            )}

            <form onSubmit={onSubmit} className="flex gap-2">
                <Textarea
                    ref={textareaRef}
                    rows={2}
                    value={data.body}
                    onChange={(e) => setData('body', e.target.value)}
                    placeholder="Leave feedback on this milestone..."
                    className="min-h-[60px] resize-none text-sm"
                    onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
                            e.preventDefault();
                            if (data.body.trim()) {
                                const form = e.currentTarget.closest('form');
                                form?.requestSubmit();
                            }
                        }
                    }}
                />
                <Button type="submit" size="sm" disabled={processing || !data.body.trim()} className="shrink-0 self-end">
                    {processing ? <LoaderCircle className="size-4 animate-spin" /> : <Send className="size-4" />}
                </Button>
            </form>
        </div>
    );
}

function ProjectSignOff({ project, token, milestones }: { project: PortalProjectDetail; token: string; milestones: PortalMilestone[] }) {
    const [submitting, setSubmitting] = useState(false);

    if (project.signed_off_at) {
        return (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
                <CheckCircle2 className="size-5 text-green-600" />
                <div>
                    <span className="text-sm font-medium text-green-700">Project signed off</span>
                    {project.signed_off_by && <span className="text-sm text-green-600"> by {project.signed_off_by}</span>}
                    <span className="ml-2 text-xs text-green-600">{formatDate(project.signed_off_at)}</span>
                </div>
            </div>
        );
    }

    const allApprovedOrCompleted = milestones.length > 0 && milestones.every(
        (m) => m.status === 'approved' || m.status === 'completed',
    );

    if (!allApprovedOrCompleted) return null;

    const handleSignOff = () => {
        setSubmitting(true);
        router.post(`/portal/${token}/project/${project.id}/sign-off`, {}, {
            preserveScroll: true,
            onSuccess: () => toast.success('Project signed off.'),
            onError: () => toast.error('Failed to sign off.'),
            onFinish: () => setSubmitting(false),
        });
    };

    return (
        <div className="mt-4 rounded-xl border border-green-200 bg-green-50 px-4 py-3">
            <p className="text-sm font-medium text-green-700">All milestones are approved. Ready for sign-off.</p>
            <Button size="sm" className="mt-2 bg-green-600 hover:bg-green-700" onClick={handleSignOff} disabled={submitting}>
                {submitting ? <LoaderCircle className="size-4 animate-spin" /> : <CheckCircle2 className="size-4" />}
                Sign Off Project
            </Button>
        </div>
    );
}

type PortalHandoffItem = {
    id: number;
    category: string;
    name: string;
    value: string | null;
    is_completed: boolean;
};

type PortalDeploymentChecklist = {
    id: number;
    name: string;
    is_completed: boolean;
};

type PortalDeployment = {
    id: number;
    environment: string;
    url: string | null;
    status: string;
    deployed_at: string | null;
    notes: string | null;
    checklist_items: PortalDeploymentChecklist[];
};

const handoffCategoryConfig: Record<string, { label: string; icon: typeof Key; color: string }> = {
    credential: { label: 'Credentials', icon: Key, color: 'text-red-600 bg-red-50 ring-red-500/20' },
    asset: { label: 'Assets', icon: Package, color: 'text-blue-600 bg-blue-50 ring-blue-500/20' },
    guide: { label: 'Guides', icon: FileText, color: 'text-green-600 bg-green-50 ring-green-500/20' },
    general: { label: 'General', icon: Link2, color: 'text-gray-600 bg-gray-50 ring-gray-500/20' },
};

const deploymentStatusConfig: Record<string, { label: string; className: string }> = {
    pending: { label: 'Pending', className: 'bg-gray-50 text-gray-600 ring-gray-500/10' },
    deployed: { label: 'Deployed', className: 'bg-blue-50 text-blue-700 ring-blue-700/10' },
    verified: { label: 'Verified', className: 'bg-green-50 text-green-700 ring-green-600/20' },
    failed: { label: 'Failed', className: 'bg-red-50 text-red-700 ring-red-600/10' },
};

function HandoffSection({ token, projectId }: { token: string; projectId: number }) {
    const [items, setItems] = useState<PortalHandoffItem[]>([]);
    const [loaded, setLoaded] = useState(false);

    const load = useCallback(async () => {
        const res = await fetch(`/portal/${token}/project/${projectId}/handoff`);
        if (res.ok) {
            const json = await res.json();
            setItems(json.items ?? []);
        }
        setLoaded(true);
    }, [token, projectId]);

    useEffect(() => { load(); }, [load]);

    if (!loaded || items.length === 0) return null;

    const categories = ['credential', 'asset', 'guide', 'general'];
    const grouped = categories
        .map((cat) => ({ cat, config: handoffCategoryConfig[cat], items: items.filter((i) => i.category === cat) }))
        .filter((g) => g.items.length > 0);

    return (
        <div>
            <h2 className="mb-4 text-lg font-semibold">Handoff Documentation</h2>
            <div className="space-y-4">
                {grouped.map((group) => {
                    const Icon = group.config.icon;
                    return (
                        <div key={group.cat}>
                            <div className="mb-2 flex items-center gap-2">
                                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${group.config.color}`}>
                                    <Icon className="size-3" />
                                    {group.config.label}
                                </span>
                            </div>
                            <div className="space-y-1.5">
                                {group.items.map((item) => (
                                    <div key={item.id} className="flex items-start gap-2.5 rounded-lg border bg-card px-3 py-2.5">
                                        <div className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border ${
                                            item.is_completed
                                                ? 'border-green-600 bg-green-600 text-white'
                                                : 'border-muted-foreground/30'
                                        }`}>
                                            {item.is_completed && <Check className="size-2.5" />}
                                        </div>
                                        <div className="min-w-0 flex-1">
                                            <span className={`text-sm font-medium ${item.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                                                {item.name}
                                            </span>
                                            {item.value && (
                                                <p className="mt-0.5 text-xs text-muted-foreground whitespace-pre-wrap break-all">
                                                    {item.value}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

function DeploymentSection({ token, projectId }: { token: string; projectId: number }) {
    const [deployments, setDeployments] = useState<PortalDeployment[]>([]);
    const [loaded, setLoaded] = useState(false);

    const load = useCallback(async () => {
        const res = await fetch(`/portal/${token}/project/${projectId}/deployments`);
        if (res.ok) {
            const json = await res.json();
            setDeployments(json.items ?? []);
        }
        setLoaded(true);
    }, [token, projectId]);

    useEffect(() => { load(); }, [load]);

    if (!loaded || deployments.length === 0) return null;

    return (
        <div>
            <h2 className="mb-4 text-lg font-semibold">Deployment Status</h2>
            <div className="space-y-4">
                {deployments.map((d) => {
                    const status = deploymentStatusConfig[d.status] ?? deploymentStatusConfig.pending;
                    const EnvIcon = d.environment === 'production' ? Globe : Server;
                    const checklist = d.checklist_items ?? [];
                    const completedChecklist = checklist.filter((i) => i.is_completed).length;

                    return (
                        <div key={d.id} className="rounded-xl border bg-card p-4 shadow-sm">
                            <div className="flex items-center gap-2.5">
                                <div className={`flex size-8 items-center justify-center rounded-lg ${
                                    d.environment === 'production' ? 'bg-orange-50 text-orange-600' : 'bg-blue-50 text-blue-600'
                                }`}>
                                    <EnvIcon className="size-4" />
                                </div>
                                <div>
                                    <div className="flex items-center gap-2">
                                        <span className="text-sm font-semibold capitalize">{d.environment}</span>
                                        <span className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${status.className}`}>
                                            {status.label}
                                        </span>
                                    </div>
                                    {d.url && (
                                        <a
                                            href={d.url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="inline-flex items-center gap-1 text-xs text-primary hover:underline"
                                        >
                                            {d.url}
                                            <ExternalLink className="size-3" />
                                        </a>
                                    )}
                                </div>
                            </div>
                            {d.deployed_at && (
                                <p className="mt-2 text-xs text-muted-foreground">
                                    Deployed: {formatDate(d.deployed_at)}
                                </p>
                            )}
                            {d.notes && (
                                <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{d.notes}</p>
                            )}
                            {checklist.length > 0 && (
                                <div className="mt-3 border-t pt-3">
                                    <h4 className="mb-2 text-xs font-medium text-muted-foreground">
                                        Go-Live Checklist ({completedChecklist}/{checklist.length})
                                    </h4>
                                    <div className="space-y-1">
                                        {checklist.map((item) => (
                                            <div key={item.id} className="flex items-center gap-2">
                                                <div className={`flex size-4 shrink-0 items-center justify-center rounded border ${
                                                    item.is_completed
                                                        ? 'border-green-600 bg-green-600 text-white'
                                                        : 'border-muted-foreground/30'
                                                }`}>
                                                    {item.is_completed && <Check className="size-2.5" />}
                                                </div>
                                                <span className={`text-sm ${item.is_completed ? 'line-through text-muted-foreground' : ''}`}>
                                                    {item.name}
                                                </span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export default function PortalProject({ client, token, project, milestones }: Props) {
    return (
        <div className="flex flex-col gap-6">
            <div>
                <Link
                    href={`/portal/${token}`}
                    className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-3.5" />
                    Back to projects
                </Link>
                <div className="flex items-start justify-between">
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-semibold">{project.name}</h1>
                            <span className="text-sm text-muted-foreground">{project.code}</span>
                        </div>
                        <div className="mt-1 flex items-center gap-3 text-sm text-muted-foreground">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${projectStatusColors[project.status] ?? ''}`}
                            >
                                {project.status.replace('_', ' ')}
                            </span>
                            {project.start_date && (
                                <span className="flex items-center gap-1">
                                    <Clock className="size-3.5" />
                                    {formatDate(project.start_date)}
                                    {project.due_date ? ` — ${formatDate(project.due_date)}` : ''}
                                </span>
                            )}
                        </div>
                    </div>
                </div>

                {project.description && (
                    <p className="mt-3 text-sm text-muted-foreground whitespace-pre-wrap">{project.description}</p>
                )}

                <div className="mt-4 rounded-xl border bg-card p-4 shadow-sm">
                    <div className="mb-2 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Overall Progress</span>
                        <span className="font-medium tabular-nums">
                            {project.done_tasks} of {project.total_tasks} tasks ({project.progress_percent}%)
                        </span>
                    </div>
                    <div className="h-2 rounded-full bg-muted">
                        <div
                            className="h-full rounded-full bg-primary transition-all"
                            style={{ width: `${project.progress_percent}%` }}
                        />
                    </div>
                </div>

                <ProjectSignOff project={project} token={token} milestones={milestones} />
            </div>

            <div>
                <h2 className="mb-4 text-lg font-semibold">Milestones</h2>
                {milestones.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No milestones defined for this project.</p>
                ) : (
                    <div className="space-y-4">
                        {milestones.map((m) => (
                            <div key={m.id} className="rounded-xl border bg-card p-5 shadow-sm">
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-2">
                                        {m.status === 'completed' ? (
                                            <CheckCircle2 className="size-5 text-green-600" />
                                        ) : (
                                            <div
                                                className={`size-5 rounded-full border-2 ${
                                                    m.status === 'in_progress' ? 'border-blue-500 bg-blue-100' : 'border-gray-300'
                                                }`}
                                            />
                                        )}
                                        <h3 className="font-medium">{m.name}</h3>
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                        {m.revision_count > 0 && (
                                            <span className="inline-flex items-center rounded-full bg-orange-50 px-2 py-0.5 text-xs font-medium text-orange-700 ring-1 ring-inset ring-orange-600/20">
                                                Revision {m.revision_count}
                                            </span>
                                        )}
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusColors[m.status] ?? statusColors.pending}`}
                                        >
                                            {m.status.replace('_', ' ')}
                                        </span>
                                    </div>
                                </div>

                                {m.description && (
                                    <p className="mt-2 text-sm text-muted-foreground">{m.description}</p>
                                )}

                                <div className="mt-3 flex items-center gap-4">
                                    {m.total_tasks > 0 && (
                                        <div className="flex items-center gap-2">
                                            <div className="h-1.5 w-20 rounded-full bg-muted">
                                                <div
                                                    className="h-full rounded-full bg-primary"
                                                    style={{ width: `${m.progress_percent}%` }}
                                                />
                                            </div>
                                            <span className="text-xs tabular-nums text-muted-foreground">
                                                {m.done_tasks}/{m.total_tasks} tasks
                                            </span>
                                        </div>
                                    )}
                                    {(m.start_date || m.due_date) && (
                                        <span className="text-xs text-muted-foreground">
                                            {formatDate(m.start_date)}
                                            {m.due_date ? ` — ${formatDate(m.due_date)}` : ''}
                                        </span>
                                    )}
                                </div>

                                <ApprovalActions milestone={m} token={token} />

                                <CommentSection
                                    milestoneId={m.id}
                                    comments={m.client_comments}
                                    token={token}
                                />
                            </div>
                        ))}
                    </div>
                )}
            </div>

            <DeploymentSection token={token} projectId={project.id} />
            <HandoffSection token={token} projectId={project.id} />
        </div>
    );
}

PortalProject.layout = (page: React.ReactNode) => <PortalLayout>{page}</PortalLayout>;
