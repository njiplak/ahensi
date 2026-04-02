import { Link, router, useForm } from '@inertiajs/react';
import { ArrowRight, ChevronRight, FileText, LoaderCircle, Receipt, Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import PortalLayout from '@/layouts/portal-layout';
import type { PortalClient, PortalInvoice, PortalProject, PortalProposal } from '@/types/portal';

const statusColors: Record<string, string> = {
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    on_hold: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-700/10',
};

const invoiceStatusColors: Record<string, string> = {
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    paid: 'bg-green-50 text-green-700 ring-green-600/20',
    cancelled: 'bg-red-50 text-red-700 ring-red-600/10',
};

const proposalStatusColors: Record<string, string> = {
    sent: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    viewed: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    accepted: 'bg-green-50 text-green-700 ring-green-600/20',
    rejected: 'bg-red-50 text-red-700 ring-red-600/10',
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatCurrency(amount: number | null): string {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

type Props = {
    client: PortalClient;
    token: string;
    projects: PortalProject[];
    recentInvoices: PortalInvoice[];
    recentProposals: PortalProposal[];
    pendingSurveys: { id: number; project_name: string | null; project_code: string | null }[];
};

function SurveyCard({ survey, token }: { survey: { id: number; project_name: string | null }; token: string }) {
    const [rating, setRating] = useState(0);
    const [hoverRating, setHoverRating] = useState(0);
    const { data, setData, post, processing, wasSuccessful } = useForm({ rating: 0, feedback: '' });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (rating === 0) return;
        data.rating = rating;
        post(`/portal/${token}/survey/${survey.id}`, {
            onSuccess: () => toast.success('Thank you for your feedback!'),
        });
    };

    if (wasSuccessful) {
        return (
            <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-center">
                <p className="text-sm font-medium text-green-700">Thank you for your feedback!</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4">
            <p className="text-sm font-medium">How was your experience with <span className="font-semibold">{survey.project_name}</span>?</p>
            <form onSubmit={handleSubmit} className="mt-3 space-y-3">
                <div className="flex gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                        <button
                            key={star}
                            type="button"
                            className="p-0.5"
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            onClick={() => setRating(star)}
                        >
                            <Star
                                className={`size-6 ${(hoverRating || rating) >= star ? 'fill-yellow-400 text-yellow-400' : 'text-muted-foreground'}`}
                            />
                        </button>
                    ))}
                </div>
                <Textarea
                    rows={2}
                    value={data.feedback}
                    onChange={(e) => setData('feedback', e.target.value)}
                    placeholder="Any additional feedback? (optional)"
                    className="resize-none text-sm"
                />
                <Button type="submit" size="sm" disabled={processing || rating === 0}>
                    {processing && <LoaderCircle className="size-4 animate-spin" />}
                    Submit Feedback
                </Button>
            </form>
        </div>
    );
}

export default function PortalDashboard({ client, token, projects, recentInvoices, recentProposals, pendingSurveys }: Props) {
    return (
        <div className="flex flex-col gap-8">
            <div>
                <h1 className="text-2xl font-semibold">
                    Welcome{client.contact_person ? `, ${client.contact_person}` : ''}
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                    View your project progress, invoices, and proposals.
                </p>
            </div>

            {pendingSurveys.length > 0 && (
                <div className="space-y-3">
                    {pendingSurveys.map((survey) => (
                        <SurveyCard key={survey.id} survey={survey} token={token} />
                    ))}
                </div>
            )}

            <div>
                <h2 className="mb-4 text-lg font-semibold">Projects</h2>
                {projects.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No projects yet.</p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {projects.map((p) => (
                            <Link
                                key={p.id}
                                href={`/portal/${token}/project/${p.id}`}
                                className="group rounded-xl border bg-card p-5 shadow-sm transition-colors hover:bg-muted/50"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <h3 className="font-medium">{p.name}</h3>
                                        <span className="text-xs text-muted-foreground">{p.code}</span>
                                    </div>
                                    <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${statusColors[p.status] ?? 'bg-gray-50 text-gray-600 ring-gray-500/10'}`}
                                    >
                                        {p.status.replace('_', ' ')}
                                    </span>
                                </div>

                                <div className="mt-4">
                                    <div className="mb-1 flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">
                                            {p.done_tasks} of {p.total_tasks} tasks
                                        </span>
                                        <span className="font-medium tabular-nums">{p.progress_percent}%</span>
                                    </div>
                                    <div className="h-1.5 rounded-full bg-muted">
                                        <div
                                            className="h-full rounded-full bg-primary transition-all"
                                            style={{ width: `${p.progress_percent}%` }}
                                        />
                                    </div>
                                </div>

                                <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                                    <span>
                                        {formatDate(p.start_date)}
                                        {p.due_date ? ` — ${formatDate(p.due_date)}` : ''}
                                    </span>
                                    <span>{p.milestones_count} milestones</span>
                                </div>

                                <div className="mt-2 flex items-center justify-end text-xs font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
                                    View details <ChevronRight className="ml-0.5 size-3" />
                                </div>
                            </Link>
                        ))}
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-semibold">Recent Invoices</h2>
                        {recentInvoices.length > 0 && (
                            <Link
                                href={`/portal/${token}/invoices`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                                View all <ArrowRight className="size-3" />
                            </Link>
                        )}
                    </div>
                    {recentInvoices.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-muted-foreground">
                            <Receipt className="size-6" />
                            <p className="text-sm">No invoices yet.</p>
                        </div>
                    ) : (
                        <div className="divide-y rounded-xl border bg-card shadow-sm">
                            {recentInvoices.map((inv) => (
                                <a
                                    key={inv.id}
                                    href={`/i/${inv.token}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-muted/50"
                                >
                                    <div>
                                        <div className="text-sm font-medium">{inv.title}</div>
                                        <div className="text-xs text-muted-foreground">{inv.code}</div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-medium tabular-nums">
                                            {formatCurrency(inv.total)}
                                        </span>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${invoiceStatusColors[inv.status] ?? ''}`}
                                        >
                                            {inv.is_overdue ? 'overdue' : inv.status}
                                        </span>
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </div>

                <div>
                    <div className="mb-3 flex items-center justify-between">
                        <h2 className="text-lg font-semibold">Recent Proposals</h2>
                        {recentProposals.length > 0 && (
                            <Link
                                href={`/portal/${token}/proposals`}
                                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                            >
                                View all <ArrowRight className="size-3" />
                            </Link>
                        )}
                    </div>
                    {recentProposals.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-8 text-muted-foreground">
                            <FileText className="size-6" />
                            <p className="text-sm">No proposals yet.</p>
                        </div>
                    ) : (
                        <div className="divide-y rounded-xl border bg-card shadow-sm">
                            {recentProposals.map((prop) => (
                                <a
                                    key={prop.id}
                                    href={`/p/${prop.token}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="flex items-center justify-between px-4 py-3 transition-colors hover:bg-muted/50"
                                >
                                    <div>
                                        <div className="text-sm font-medium">{prop.title}</div>
                                        <div className="text-xs text-muted-foreground">{prop.code}</div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <span className="text-sm font-medium tabular-nums">
                                            {formatCurrency(prop.total)}
                                        </span>
                                        <span
                                            className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium capitalize ring-1 ring-inset ${proposalStatusColors[prop.status] ?? ''}`}
                                        >
                                            {prop.status}
                                        </span>
                                    </div>
                                </a>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

PortalDashboard.layout = (page: React.ReactNode) => <PortalLayout>{page}</PortalLayout>;
