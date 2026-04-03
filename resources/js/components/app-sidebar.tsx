import { Link } from '@inertiajs/react';
import {
    Activity,
    BookOpen,
    Briefcase,
    Clock,
    CreditCard,
    Folder,
    FolderKanban,
    LayoutGrid,
    ListChecks,
    Receipt,
    ScrollText,
    ShoppingCart,
    UserCheck,
    Users,
    Wallet,
} from 'lucide-react';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { useCan } from '@/hooks/use-can';
import { index as backofficeIndex } from '@/routes/backoffice';
import { index as clientIndex } from '@/routes/backoffice/client';
import { index as projectIndex } from '@/routes/backoffice/project';
import { index as leadIndex } from '@/routes/backoffice/lead';
import { index as serviceIndex } from '@/routes/backoffice/service';
import { index as proposalIndex } from '@/routes/backoffice/proposal';
import { index as invoiceIndex } from '@/routes/backoffice/invoice';
import { index as expenseIndex } from '@/routes/backoffice/expense';
import { index as creditNoteIndex } from '@/routes/backoffice/credit-note';
import { index as teamIndex } from '@/routes/backoffice/team';
import type { NavItem } from '@/types';
import AppLogo from './app-logo';

const mainNavItems: NavItem[] = [
    {
        title: 'Dashboard',
        href: backofficeIndex(),
        icon: LayoutGrid,
    },
    {
        title: 'Team',
        href: teamIndex(),
        icon: Users,
        permission: 'user.view',
    },
    {
        title: 'Leads',
        href: leadIndex(),
        icon: UserCheck,
        permission: 'lead.view',
    },
    {
        title: 'Clients',
        href: clientIndex(),
        icon: Briefcase,
        permission: 'client.view',
    },
    {
        title: 'Projects',
        href: projectIndex(),
        icon: FolderKanban,
        permission: 'project.view',
    },
    {
        title: 'Operations',
        href: { url: '/backoffice/ops-dashboard', method: 'get' as const },
        icon: Activity,
        permission: 'project.view',
    },
    {
        title: 'Workload',
        href: { url: '/backoffice/workload', method: 'get' as const },
        icon: ListChecks,
        permission: 'task.view',
    },
    {
        title: 'Timesheet',
        href: { url: '/backoffice/timesheet', method: 'get' as const },
        icon: Clock,
        permission: 'time_entry.view',
    },
    {
        title: 'Services',
        href: serviceIndex(),
        icon: ShoppingCart,
        permission: 'service.view',
    },
    {
        title: 'Proposals',
        href: proposalIndex(),
        icon: ScrollText,
        permission: 'proposal.view',
    },
    {
        title: 'Invoices',
        href: invoiceIndex(),
        icon: Receipt,
        permission: 'invoice.view',
    },
    {
        title: 'Credit Notes',
        href: creditNoteIndex(),
        icon: CreditCard,
        permission: 'invoice.view',
    },
    {
        title: 'Expenses',
        href: expenseIndex(),
        icon: Wallet,
        permission: 'expense.view',
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'Repository',
        href: 'https://github.com/laravel/react-starter-kit',
        icon: Folder,
    },
    {
        title: 'Documentation',
        href: 'https://laravel.com/docs/starter-kits#react',
        icon: BookOpen,
    },
];

export function AppSidebar() {
    const { can } = useCan();

    const filteredNavItems = mainNavItems.filter(
        (item) => !item.permission || can(item.permission),
    );

    return (
        <Sidebar collapsible="icon" variant="inset">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={backofficeIndex()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={filteredNavItems} />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
