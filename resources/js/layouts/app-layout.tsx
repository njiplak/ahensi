import { Link, usePage } from '@inertiajs/react';
import type { LucideIcon } from 'lucide-react';
import {
    BarChart3,
    BookOpen,
    Building2,
    ChevronRight,
    ChevronsUpDown,
    FileText,
    FolderKanban,
    LayoutDashboard,
    LogOut,
    Lightbulb,
    Receipt,
    ScrollText,
    Settings,
    TrendingUp,
    Users,
    Wallet,
    UserSearch,
} from 'lucide-react';
import { useCan } from '@/hooks/use-can';
import AppLogo from '@/components/app-logo';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import {
    Collapsible,
    CollapsibleContent,
    CollapsibleTrigger,
} from '@/components/ui/collapsible';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Separator } from '@/components/ui/separator';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
    SidebarTrigger,
    useSidebar,
} from '@/components/ui/sidebar';
import { useIsMobile } from '@/hooks/use-mobile';
import { logout } from '@/routes';
import backoffice from '@/routes/backoffice';
import type { SharedData, AppLayoutProps } from '@/types';

function getInitials(name: string) {
    return name
        .split(' ')
        .map((w) => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);
}

function SidebarUser() {
    const { state } = useSidebar();
    const isMobile = useIsMobile();
    const user = usePage<SharedData>().props.auth.user;

    return (
        <SidebarMenu>
            <SidebarMenuItem>
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <SidebarMenuButton
                            size="lg"
                            className="data-[state=open]:bg-sidebar-accent"
                        >
                            <Avatar className="h-8 w-8 rounded-full">
                                <AvatarFallback className="rounded-full bg-primary text-primary-foreground">
                                    {getInitials(user.name)}
                                </AvatarFallback>
                            </Avatar>
                            <div className="grid flex-1 text-left text-sm leading-tight">
                                <span className="truncate font-medium">
                                    {user.name}
                                </span>
                                <span className="truncate text-xs text-muted-foreground">
                                    {user.email}
                                </span>
                            </div>
                            <ChevronsUpDown className="ml-auto size-4" />
                        </SidebarMenuButton>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                        className="w-(--radix-dropdown-menu-trigger-width) min-w-56 rounded-lg"
                        align="end"
                        side={
                            isMobile
                                ? 'bottom'
                                : state === 'collapsed'
                                  ? 'left'
                                  : 'bottom'
                        }
                    >
                        <DropdownMenuLabel className="p-0 font-normal">
                            <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                                <Avatar className="h-8 w-8 rounded-full">
                                    <AvatarFallback className="rounded-full bg-neutral-200 text-black dark:bg-neutral-700 dark:text-white">
                                        {getInitials(user.name)}
                                    </AvatarFallback>
                                </Avatar>
                                <div className="grid flex-1 text-left text-sm leading-tight">
                                    <span className="truncate font-medium">
                                        {user.name}
                                    </span>
                                    <span className="truncate text-xs text-muted-foreground">
                                        {user.email}
                                    </span>
                                </div>
                            </div>
                        </DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                            <Link
                                className="block w-full cursor-pointer"
                                href={logout()}
                                as="button"
                            >
                                <LogOut className="mr-2" />
                                Log out
                            </Link>
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            </SidebarMenuItem>
        </SidebarMenu>
    );
}

type SubMenuItem = {
    title: string;
    href: string;
};

type MenuItem = {
    title: string;
    href: string;
    icon: LucideIcon;
    permission?: string;
    children?: SubMenuItem[];
};

const menuItems: MenuItem[] = [
    { title: 'Dashboard', href: backoffice.index.url(), icon: LayoutDashboard },
    { title: 'Team', href: backoffice.team.index.url(), icon: Users, permission: 'user.view' },
    { title: 'Leads', href: backoffice.lead.index.url(), icon: UserSearch, permission: 'lead.view' },
    { title: 'Discovery', href: backoffice.saasStartup.index.url(), icon: Lightbulb, permission: 'saas-startup.view' },
    { title: 'Proposals', href: backoffice.proposal.index.url(), icon: FileText, permission: 'proposal.view' },
    { title: 'Contracts', href: backoffice.contract.index.url(), icon: ScrollText, permission: 'proposal.view' },
    { title: 'Clients', href: backoffice.client.index.url(), icon: Building2, permission: 'client.view' },
    { title: 'Projects', href: backoffice.project.index.url(), icon: FolderKanban, permission: 'project.view' },
    { title: 'Resources', href: backoffice.resource.index.url(), icon: BarChart3, permission: 'resource.view' },
    {
        title: 'Analytics',
        href: backoffice.analytics.index.url(),
        icon: TrendingUp,
        permission: 'resource.view',
        children: [
            { title: 'Sales', href: backoffice.analytics.index.url() + '/sales' },
            { title: 'Project', href: backoffice.analytics.index.url() },
        ],
    },
    { title: 'Services', href: backoffice.service.index.url(), icon: BookOpen, permission: 'service.view' },
    { title: 'Invoices', href: backoffice.invoice.index.url(), icon: Receipt, permission: 'invoice.view' },
    { title: 'Expenses', href: backoffice.expense.index.url(), icon: Wallet, permission: 'expense.view' },
    { title: 'Settings', href: backoffice.setting.setting.index.url(), icon: Settings, permission: 'setting.manage' },
];

export default function AppLayout({ children }: AppLayoutProps) {
    const page = usePage<SharedData>();
    const { sidebarOpen: isOpen } = page.props;
    const currentUrl = page.url;
    const { can } = useCan();

    function isMenuActive(href: string) {
        const path = currentUrl.split('?')[0];
        if (href === backoffice.index.url()) {
            return path === href;
        }
        return path === href || path.startsWith(href + '/');
    }

    const filteredItems = menuItems.filter(
        (item) => !item.permission || can(item.permission),
    );

    return (
        <SidebarProvider defaultOpen={isOpen}>
            <Sidebar collapsible="icon" variant="sidebar">
                <SidebarHeader>
                    <SidebarMenu>
                        <SidebarMenuItem>
                            <SidebarMenuButton size="lg" asChild>
                                <Link href={backoffice.index.url()} prefetch>
                                    <AppLogo />
                                </Link>
                            </SidebarMenuButton>
                        </SidebarMenuItem>
                    </SidebarMenu>
                </SidebarHeader>
                <SidebarContent>
                    <SidebarGroup>
                        <SidebarGroupLabel>Menu</SidebarGroupLabel>
                        <SidebarGroupContent>
                            <SidebarMenu>
                                {filteredItems.map((item) =>
                                    item.children ? (
                                        <Collapsible
                                            key={item.title}
                                            asChild
                                            defaultOpen={currentUrl.split('?')[0].startsWith(item.href)}
                                            className="group/collapsible"
                                        >
                                            <SidebarMenuItem>
                                                <CollapsibleTrigger asChild>
                                                    <SidebarMenuButton isActive={isMenuActive(item.href)} tooltip={item.title}>
                                                        <item.icon />
                                                        <span>{item.title}</span>
                                                        <ChevronRight className="ml-auto size-4 transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
                                                    </SidebarMenuButton>
                                                </CollapsibleTrigger>
                                                <CollapsibleContent>
                                                    <SidebarMenuSub>
                                                        {item.children.map((sub) => (
                                                            <SidebarMenuSubItem key={sub.title}>
                                                                <SidebarMenuSubButton asChild isActive={currentUrl.split('?')[0] === sub.href}>
                                                                    <Link href={sub.href}>
                                                                        <span>{sub.title}</span>
                                                                    </Link>
                                                                </SidebarMenuSubButton>
                                                            </SidebarMenuSubItem>
                                                        ))}
                                                    </SidebarMenuSub>
                                                </CollapsibleContent>
                                            </SidebarMenuItem>
                                        </Collapsible>
                                    ) : (
                                        <SidebarMenuItem key={item.title}>
                                            <SidebarMenuButton asChild isActive={isMenuActive(item.href)}>
                                                <Link href={item.href}>
                                                    <item.icon />
                                                    <span>{item.title}</span>
                                                </Link>
                                            </SidebarMenuButton>
                                        </SidebarMenuItem>
                                    ),
                                )}
                            </SidebarMenu>
                        </SidebarGroupContent>
                    </SidebarGroup>
                </SidebarContent>
                <SidebarFooter>
                    <SidebarUser />
                </SidebarFooter>
            </Sidebar>
            <SidebarInset className="overflow-x-hidden">
                <header className="flex shrink-0 items-center gap-2 border-b px-4 py-2.5 sm:px-6 sm:py-3">
                    <SidebarTrigger />
                    <Separator orientation="vertical" className="mx-1 h-5" />
                    <h1 className="text-sm font-semibold tracking-tight sm:text-base">
                        {page.props.name}
                    </h1>
                </header>
                <div className="flex flex-1 flex-col gap-4 p-3 sm:p-4 md:p-6">
                    {children}
                </div>
            </SidebarInset>
        </SidebarProvider>
    );
}
