import { router } from '@inertiajs/react';
import {
    ArrowLeft,
    Briefcase,
    Calendar,
    Clock,
    DollarSign,
    Mail,
    Pencil,
    Phone,
    TrendingUp,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import AppLayout from '@/layouts/app-layout';
import { edit, index } from '@/routes/backoffice/team';
import type { TeamMember } from '@/types/team';

type MemberProject = {
    id: number;
    code: string;
    name: string;
    status: string;
    type: string;
    client_name: string | null;
    role: string;
    hourly_rate: string | null;
    hours_logged: number;
};

type RecentTimeEntry = {
    id: number;
    date: string;
    duration_minutes: number;
    description: string | null;
    is_billable: boolean;
    project: { id: number; name: string; code: string } | null;
    task: { id: number; title: string } | null;
};

type Utilization = {
    hours_this_week: number;
    hours_this_month: number;
    billable_hours_this_week: number;
    billable_hours_this_month: number;
    capacity_per_week: number;
};

type Props = {
    member: TeamMember;
    projects: MemberProject[];
    recentTimeEntries: RecentTimeEntry[];
    utilization: Utilization;
};

const statusColors: Record<string, string> = {
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    inactive: 'bg-gray-50 text-gray-600 ring-gray-500/10',
};

const projectStatusColors: Record<string, string> = {
    draft: 'bg-gray-50 text-gray-600 ring-gray-500/10',
    active: 'bg-green-50 text-green-700 ring-green-600/20',
    on_hold: 'bg-yellow-50 text-yellow-700 ring-yellow-600/20',
    completed: 'bg-blue-50 text-blue-700 ring-blue-700/10',
    cancelled: 'bg-red-50 text-red-700 ring-red-600/10',
};

function formatDate(date: string | null): string {
    if (!date) return '-';
    return new Date(date).toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    });
}

function formatCurrency(value: number | string | null | undefined): string {
    if (value === null || value === undefined || value === '') return '-';
    const num = typeof value === 'string' ? parseFloat(value) : value;
    if (isNaN(num)) return '-';
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(num);
}

function formatHours(minutes: number): string {
    const hours = Math.floor(minutes / 60);
    const mins = minutes % 60;
    if (hours === 0) return `${mins}m`;
    if (mins === 0) return `${hours}h`;
    return `${hours}h ${mins}m`;
}

function UtilizationBar({ used, capacity, label }: { used: number; capacity: number; label: string }) {
    const percentage = capacity > 0 ? Math.min((used / capacity) * 100, 100) : 0;
    const overCapacity = capacity > 0 && used > capacity;

    return (
        <div>
            <div className="mb-1 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">{label}</span>
                <span className="font-medium">
                    {used}h / {capacity}h
                    <span className={`ml-1 text-xs ${overCapacity ? 'text-red-600' : 'text-muted-foreground'}`}>
                        ({Math.round(percentage)}%)
                    </span>
                </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                    className={`h-full rounded-full transition-all ${
                        overCapacity
                            ? 'bg-red-500'
                            : percentage >= 80
                              ? 'bg-orange-500'
                              : 'bg-green-500'
                    }`}
                    style={{ width: `${Math.min(percentage, 100)}%` }}
                />
            </div>
        </div>
    );
}

function ProfileCard({ member }: { member: TeamMember }) {
    return (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Profile
            </h3>
            <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {member.email && (
                    <div>
                        <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Mail className="size-3.5" />
                            Email
                        </dt>
                        <dd className="mt-1 text-sm font-medium">{member.email}</dd>
                    </div>
                )}
                {member.phone && (
                    <div>
                        <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                            <Phone className="size-3.5" />
                            Phone
                        </dt>
                        <dd className="mt-1 text-sm font-medium">{member.phone}</dd>
                    </div>
                )}
                <div>
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Briefcase className="size-3.5" />
                        Department
                    </dt>
                    <dd className="mt-1 text-sm font-medium capitalize">
                        {member.department?.replace(/_/g, ' ') ?? '-'}
                    </dd>
                </div>
                <div>
                    <dt className="text-sm text-muted-foreground">Employment</dt>
                    <dd className="mt-1 text-sm font-medium capitalize">
                        {member.employment_type.replace(/_/g, ' ')}
                    </dd>
                </div>
                <div>
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Clock className="size-3.5" />
                        Capacity
                    </dt>
                    <dd className="mt-1 text-sm font-medium">
                        {member.capacity_hours_per_week}h / week
                    </dd>
                </div>
                <div>
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <Calendar className="size-3.5" />
                        Joined
                    </dt>
                    <dd className="mt-1 text-sm font-medium">
                        {formatDate(member.joined_at)}
                    </dd>
                </div>
            </dl>
        </div>
    );
}

function RatesCard({ member }: { member: TeamMember }) {
    return (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Rates
            </h3>
            <dl className="space-y-3">
                <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <DollarSign className="size-3.5" />
                        Cost Rate
                    </dt>
                    <dd className="text-sm font-medium">
                        {formatCurrency(member.hourly_cost_rate)}
                        {member.hourly_cost_rate && <span className="text-xs text-muted-foreground"> /hr</span>}
                    </dd>
                </div>
                <div className="flex items-center justify-between">
                    <dt className="flex items-center gap-1.5 text-sm text-muted-foreground">
                        <TrendingUp className="size-3.5" />
                        Billable Rate
                    </dt>
                    <dd className="text-sm font-medium">
                        {formatCurrency(member.billable_rate)}
                        {member.billable_rate && <span className="text-xs text-muted-foreground"> /hr</span>}
                    </dd>
                </div>
            </dl>
        </div>
    );
}

function UtilizationCard({ utilization }: { utilization: Utilization }) {
    const weekCapacity = utilization.capacity_per_week;
    const monthCapacity = utilization.capacity_per_week * 4;

    return (
        <div className="rounded-xl border border-border bg-card p-5 shadow-sm">
            <h3 className="mb-4 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                Utilization
            </h3>
            <div className="space-y-4">
                <UtilizationBar
                    used={utilization.hours_this_week}
                    capacity={weekCapacity}
                    label="This Week"
                />
                <UtilizationBar
                    used={utilization.hours_this_month}
                    capacity={monthCapacity}
                    label="This Month"
                />
                <div className="border-t pt-3">
                    <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Billable (week)</span>
                        <span className="font-medium">
                            {utilization.billable_hours_this_week}h
                            {utilization.hours_this_week > 0 && (
                                <span className="ml-1 text-xs text-muted-foreground">
                                    ({Math.round((utilization.billable_hours_this_week / utilization.hours_this_week) * 100)}%)
                                </span>
                            )}
                        </span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">Billable (month)</span>
                        <span className="font-medium">
                            {utilization.billable_hours_this_month}h
                            {utilization.hours_this_month > 0 && (
                                <span className="ml-1 text-xs text-muted-foreground">
                                    ({Math.round((utilization.billable_hours_this_month / utilization.hours_this_month) * 100)}%)
                                </span>
                            )}
                        </span>
                    </div>
                </div>
            </div>
        </div>
    );
}

function ProjectsTab({ projects }: { projects: MemberProject[] }) {
    if (projects.length === 0) {
        return (
            <div className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
                <p className="text-sm text-muted-foreground">Not assigned to any projects.</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/50">
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Project</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Client</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Role</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Status</th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Hours</th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Rate</th>
                        </tr>
                    </thead>
                    <tbody>
                        {projects.map((project) => (
                            <tr key={project.id} className="border-b last:border-0">
                                <td className="px-4 py-3">
                                    <div className="font-medium">{project.name}</div>
                                    <div className="text-xs text-muted-foreground">{project.code}</div>
                                </td>
                                <td className="px-4 py-3 text-muted-foreground">
                                    {project.client_name ?? '-'}
                                </td>
                                <td className="px-4 py-3">
                                    <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                        {project.role.replace(/_/g, ' ')}
                                    </span>
                                </td>
                                <td className="px-4 py-3">
                                    <span
                                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${projectStatusColors[project.status] ?? ''}`}
                                    >
                                        {project.status.replace(/_/g, ' ')}
                                    </span>
                                </td>
                                <td className="px-4 py-3 text-right font-medium">
                                    {project.hours_logged}h
                                </td>
                                <td className="px-4 py-3 text-right text-muted-foreground">
                                    {formatCurrency(project.hourly_rate)}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

function TimeLogTab({ entries }: { entries: RecentTimeEntry[] }) {
    if (entries.length === 0) {
        return (
            <div className="rounded-xl border border-border bg-card p-8 text-center shadow-sm">
                <p className="text-sm text-muted-foreground">No time entries recorded.</p>
            </div>
        );
    }

    return (
        <div className="rounded-xl border border-border bg-card shadow-sm">
            <div className="overflow-x-auto">
                <table className="w-full text-sm">
                    <thead>
                        <tr className="border-b bg-muted/50">
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Date</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Project</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Task</th>
                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Description</th>
                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Duration</th>
                            <th className="px-4 py-3 text-center font-medium text-muted-foreground">Billable</th>
                        </tr>
                    </thead>
                    <tbody>
                        {entries.map((entry) => (
                            <tr key={entry.id} className="border-b last:border-0">
                                <td className="px-4 py-3 whitespace-nowrap">
                                    {formatDate(entry.date)}
                                </td>
                                <td className="px-4 py-3">
                                    {entry.project ? (
                                        <div>
                                            <div className="font-medium">{entry.project.name}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {entry.project.code}
                                            </div>
                                        </div>
                                    ) : (
                                        <span className="text-muted-foreground">-</span>
                                    )}
                                </td>
                                <td className="max-w-[200px] truncate px-4 py-3 text-muted-foreground">
                                    {entry.task?.title ?? '-'}
                                </td>
                                <td className="max-w-[250px] truncate px-4 py-3 text-muted-foreground">
                                    {entry.description ?? '-'}
                                </td>
                                <td className="px-4 py-3 text-right font-medium whitespace-nowrap">
                                    {formatHours(entry.duration_minutes)}
                                </td>
                                <td className="px-4 py-3 text-center">
                                    {entry.is_billable ? (
                                        <span className="inline-flex items-center rounded-full bg-green-50 px-2 py-0.5 text-xs font-medium text-green-700 ring-1 ring-inset ring-green-600/20">
                                            Yes
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center rounded-full bg-gray-50 px-2 py-0.5 text-xs font-medium text-gray-600 ring-1 ring-inset ring-gray-500/10">
                                            No
                                        </span>
                                    )}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </div>
    );
}

export default function TeamDetail({ member, projects, recentTimeEntries, utilization }: Props) {
    const roleName = member.roles?.[0]?.name;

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
                            <h1 className="text-xl font-semibold">{member.name}</h1>
                            {member.job_title && (
                                <span className="text-sm text-muted-foreground">
                                    {member.job_title}
                                </span>
                            )}
                        </div>
                        <div className="mt-1 flex items-center gap-2">
                            <span
                                className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${statusColors[member.status] ?? ''}`}
                            >
                                {member.status}
                            </span>
                            {roleName && (
                                <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-0.5 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
                                    {roleName.replace(/_/g, ' ')}
                                </span>
                            )}
                        </div>
                    </div>
                </div>
                <Button
                    variant="outline"
                    onClick={() => router.visit(edit(member.id).url)}
                >
                    <Pencil className="size-4" />
                    <span className="hidden sm:inline">Edit</span>
                </Button>
            </div>

            <Tabs defaultValue="overview">
                <TabsList variant="line">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="projects">
                        Projects
                        {projects.length > 0 && (
                            <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                                {projects.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                    <TabsTrigger value="time-log">
                        Time Log
                        {recentTimeEntries.length > 0 && (
                            <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">
                                {recentTimeEntries.length}
                            </Badge>
                        )}
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="overview">
                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                        <div className="lg:col-span-2">
                            <ProfileCard member={member} />
                        </div>
                        <div className="space-y-6">
                            <UtilizationCard utilization={utilization} />
                            <RatesCard member={member} />
                        </div>
                    </div>
                </TabsContent>

                <TabsContent value="projects">
                    <ProjectsTab projects={projects} />
                </TabsContent>

                <TabsContent value="time-log">
                    <TimeLogTab entries={recentTimeEntries} />
                </TabsContent>
            </Tabs>
        </div>
    );
}

TeamDetail.layout = (page: React.ReactNode) => <AppLayout>{page}</AppLayout>;
