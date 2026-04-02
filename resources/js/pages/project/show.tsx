import { router } from '@inertiajs/react';
import { ArrowLeft, Calendar, Clock, DollarSign, Pencil } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/layouts/app-layout';
import { edit, index } from '@/routes/backoffice/project';
import type { Milestone } from '@/types/milestone';
import type { Project } from '@/types/project';
import type { TeamMember } from '@/types/team';

import ActivityTab from './partials/activity-tab';
import BillingTab from './partials/billing-tab';
import BriefTab from './partials/brief-tab';
import DeploymentTab from './partials/deployment-tab';
import RetainerTab from './partials/retainer-tab';
import FilesTab from './partials/files-tab';
import HandoffTab from './partials/handoff-tab';
import MembersTab from './partials/members-tab';
import MilestonesTab from './partials/milestones-tab';
import TasksTab from './partials/tasks-tab';
import TimelineTab from './partials/timeline-tab';

const statusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    on_hold: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    cancelled: 'bg-red-50 text-red-700 ring-red-600/10',
};

const priorityColors: Record<string, string> = {
    low: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    medium: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    high: 'bg-orange-50 text-orange-700 ring-orange-600/20',
    urgent: 'bg-red-50 text-red-700 ring-red-600/10',
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatCurrency(amount: number | null): string {
    if (amount === null || amount === undefined) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(amount);
}

type BillingSummary = {
    unbilled_time_entries: number;
    unbilled_milestones: number;
    unbilled_expenses: number;
};

type Props = {
    project: Project;
    members: TeamMember[];
    projectMemberCount: number;
    billingSummary: BillingSummary;
};

function ProjectOverview({ project }: { project: Project }) {
    return (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <div className="space-y-6 lg:col-span-2">
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Details
                    </h3>
                    <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div>
                            <dt className="text-sm text-muted-foreground">Client</dt>
                            <dd className="mt-1 text-sm font-medium">
                                {project.client?.name ?? '-'}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">Type</dt>
                            <dd className="mt-1 text-sm font-medium capitalize">
                                {project.type.replace('_', ' ')}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">Start Date</dt>
                            <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                                <Calendar className="size-3.5 text-muted-foreground" />
                                {formatDate(project.start_date)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-sm text-muted-foreground">Due Date</dt>
                            <dd className="mt-1 flex items-center gap-1.5 text-sm font-medium">
                                <Calendar className="size-3.5 text-muted-foreground" />
                                {formatDate(project.due_date)}
                            </dd>
                        </div>
                    </dl>
                    {project.description && (
                        <div className="mt-4 border-t pt-4">
                            <dt className="text-sm text-muted-foreground">Description</dt>
                            <dd className="mt-1 text-sm whitespace-pre-wrap">
                                {project.description}
                            </dd>
                        </div>
                    )}
                </div>
            </div>

            <div className="space-y-6">
                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Financials
                    </h3>
                    <dl className="space-y-3">
                        <div className="flex items-center justify-between">
                            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                <DollarSign className="size-3.5" />
                                Budget
                            </dt>
                            <dd className="text-sm font-medium">
                                {formatCurrency(project.budget_amount)}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                <Clock className="size-3.5" />
                                Hourly Rate
                            </dt>
                            <dd className="text-sm font-medium">
                                {formatCurrency(project.hourly_rate)}
                            </dd>
                        </div>
                        <div className="flex items-center justify-between">
                            <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                <Clock className="size-3.5" />
                                Est. Hours
                            </dt>
                            <dd className="text-sm font-medium">
                                {project.estimated_hours != null
                                    ? `${project.estimated_hours}h`
                                    : '-'}
                            </dd>
                        </div>
                        {project.type === 'retainer' && project.retainer_monthly_amount != null && (
                            <div className="flex items-center justify-between">
                                <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <DollarSign className="size-3.5" />
                                    Monthly Retainer
                                </dt>
                                <dd className="text-sm font-medium">
                                    {formatCurrency(project.retainer_monthly_amount)}
                                </dd>
                            </div>
                        )}
                        {project.type === 'retainer' && project.retainer_hours_bank != null && (
                            <div className="flex items-center justify-between">
                                <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                                    <Clock className="size-3.5" />
                                    Hours Bank
                                </dt>
                                <dd className="text-sm font-medium">
                                    {project.retainer_hours_bank}h / month
                                </dd>
                            </div>
                        )}
                    </dl>
                </div>

                <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
                    <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                        Milestones
                    </h3>
                    {project.milestones && project.milestones.length > 0 ? (
                        <ul className="space-y-2">
                            {project.milestones.map((m) => (
                                <li
                                    key={m.id}
                                    className="flex items-center justify-between text-sm"
                                >
                                    <span className="truncate">{m.name}</span>
                                    <span
                                        className={`inline-flex items-center rounded-full px-1.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                                            m.status === 'completed'
                                                ? 'bg-green-50 text-green-700 ring-green-600/20'
                                                : m.status === 'in_progress'
                                                  ? 'bg-blue-50 text-blue-700 ring-blue-700/10'
                                                  : 'bg-gray-50 text-gray-600 ring-gray-500/10'
                                        }`}
                                    >
                                        {m.status.replace('_', ' ')}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-muted-foreground">No milestones yet.</p>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function ProjectShow({ project, members, projectMemberCount, billingSummary }: Props) {
    return (
        <div className="flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        onClick={() => router.visit(index().url)}
                    >
                        <ArrowLeft className="size-4" />
                    </Button>
                    <div>
                        <div className="flex items-center gap-2">
                            <h1 className="text-xl font-semibold">{project.name}</h1>
                            <span className="text-sm text-muted-foreground">
                                {project.code}
                            </span>
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusColors[project.status] ?? ''}`}
                            >
                                {project.status.replace('_', ' ')}
                            </span>
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${priorityColors[project.priority] ?? ''}`}
                            >
                                {project.priority}
                            </span>
                        </div>
                    </div>
                </div>
                <Button
                    variant="outline"
                    onClick={() => router.visit(edit(project.id).url)}
                >
                    <Pencil className="size-4" />
                    <span className="hidden sm:inline">Edit</span>
                </Button>
            </div>

            <Tabs defaultValue="overview">
                <TabsList variant="line">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="members">
                        Members
                        {projectMemberCount > 0 && (
                            <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                                {projectMemberCount}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="tasks">Tasks</TabsTrigger>
                    <TabsTrigger value="files">Files</TabsTrigger>
                    <TabsTrigger value="timeline">Timeline</TabsTrigger>
                    <TabsTrigger value="milestones">
                        Milestones
                        {project.milestones && project.milestones.length > 0 && (
                            <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                                {project.milestones.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="billing">
                        Billing
                        {(billingSummary.unbilled_time_entries > 0 ||
                            billingSummary.unbilled_milestones > 0 ||
                            billingSummary.unbilled_expenses > 0) && (
                            <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                                {billingSummary.unbilled_time_entries +
                                    billingSummary.unbilled_milestones +
                                    billingSummary.unbilled_expenses}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="activity">Activity</TabsTrigger>
                    <TabsTrigger value="brief">Brief</TabsTrigger>
                    <TabsTrigger value="handoff">Handoff</TabsTrigger>
                    <TabsTrigger value="deployment">Deployment</TabsTrigger>
                    {project.type === 'retainer' && (
                        <TabsTrigger value="retainer">Retainer</TabsTrigger>
                    )}
                </TabsList>

                <TabsContent value="overview">
                    <ProjectOverview project={project} />
                </TabsContent>

                <TabsContent value="members">
                    <MembersTab project={project} allMembers={members} />
                </TabsContent>

                <TabsContent value="tasks">
                    <TasksTab
                        project={project}
                        milestones={project.milestones ?? []}
                        members={members}
                    />
                </TabsContent>

                <TabsContent value="files">
                    <FilesTab project={project} />
                </TabsContent>

                <TabsContent value="timeline">
                    <TimelineTab project={project} />
                </TabsContent>

                <TabsContent value="milestones">
                    <MilestonesTab project={project} />
                </TabsContent>

                <TabsContent value="billing">
                    <BillingTab project={project} billingSummary={billingSummary} />
                </TabsContent>

                <TabsContent value="activity">
                    <ActivityTab project={project} />
                </TabsContent>

                <TabsContent value="brief">
                    <BriefTab project={project} />
                </TabsContent>

                <TabsContent value="handoff">
                    <HandoffTab project={project} />
                </TabsContent>

                <TabsContent value="deployment">
                    <DeploymentTab project={project} />
                </TabsContent>

                {project.type === 'retainer' && (
                    <TabsContent value="retainer">
                        <RetainerTab project={project} />
                    </TabsContent>
                )}
            </Tabs>
        </div>
    );
}

ProjectShow.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
