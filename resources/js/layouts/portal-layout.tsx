import { Link, usePage } from '@inertiajs/react';
import { FolderKanban, FileText, Receipt } from 'lucide-react';
import type { PortalClient } from '@/types/portal';

type PortalPageProps = {
    client: PortalClient;
    token: string;
};

type NavItem = {
    label: string;
    href: string;
    icon: React.ElementType;
    match: string;
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
    const { client, token } = usePage<{ props: PortalPageProps }>().props as unknown as PortalPageProps;
    const currentUrl = usePage().url;

    const navItems: NavItem[] = [
        { label: 'Projects', href: `/portal/${token}`, icon: FolderKanban, match: `/portal/${token}` },
        { label: 'Invoices', href: `/portal/${token}/invoices`, icon: Receipt, match: `/portal/${token}/invoices` },
        { label: 'Proposals', href: `/portal/${token}/proposals`, icon: FileText, match: `/portal/${token}/proposals` },
    ];

    function isActive(item: NavItem) {
        if (item.match === `/portal/${token}`) {
            return currentUrl === item.match || currentUrl.startsWith(`/portal/${token}/project/`);
        }
        return currentUrl.startsWith(item.match);
    }

    return (
        <div className="min-h-screen bg-background">
            <header className="border-b bg-card">
                <div className="mx-auto max-w-6xl px-4 sm:px-6">
                    <div className="flex h-14 items-center justify-between">
                        <div className="flex items-center gap-3">
                            <Link href={`/portal/${token}`} className="font-semibold">
                                {client?.name ?? 'Client Portal'}
                            </Link>
                            <span className="hidden text-xs text-muted-foreground sm:inline">
                                Client Portal
                            </span>
                        </div>
                    </div>
                    <nav className="-mb-px flex gap-4">
                        {navItems.map((item) => (
                            <Link
                                key={item.label}
                                href={item.href}
                                className={`inline-flex items-center gap-1.5 border-b-2 px-1 pb-2.5 text-sm font-medium transition-colors ${
                                    isActive(item)
                                        ? 'border-primary text-primary'
                                        : 'border-transparent text-muted-foreground hover:text-foreground'
                                }`}
                            >
                                <item.icon className="size-4" />
                                {item.label}
                            </Link>
                        ))}
                    </nav>
                </div>
            </header>
            <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
                {children}
            </main>
        </div>
    );
}
