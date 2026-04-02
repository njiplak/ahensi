# Ahensi - Digital Agency Management Platform

## Purpose
Ahensi (also known as Kawakib) is a digital agency management SaaS MVP. It manages the full agency workflow: leads, clients, proposals, projects, tasks, milestones, time tracking, expenses, invoices, and team management.

## Tech Stack

### Backend
- **PHP 8.2+** with **Laravel 12**
- **SQLite** database (dev)
- **Pest 4** for testing
- **Laravel Pint** (Laravel preset) for PHP linting/formatting
- **Spatie packages**: laravel-permission (RBAC), laravel-medialibrary (file uploads), laravel-query-builder (filtering/sorting)
- **Inertia.js 2** (server-side adapter) for SPA bridge
- **DomPDF** for PDF generation (invoices/proposals)
- **Maatwebsite Excel** for spreadsheet exports

### Frontend
- **React 19** with **TypeScript** (strict mode, noImplicitAny: false)
- **Inertia.js 2** (React adapter)
- **Tailwind CSS 4** with **Vite 7**
- **Radix UI** primitives + **shadcn/ui** component patterns (class-variance-authority, clsx, tailwind-merge)
- **TanStack Table** for data tables
- **Recharts** for charts
- **Lucide React** for icons
- **Sonner** for toast notifications
- **date-fns** for date formatting
- **Laravel Wayfinder** for type-safe route generation

### Tooling
- **Bun** as JS package manager (bun.lock)
- **ESLint 9** with flat config (TypeScript, React, Prettier integration)
- **Prettier** with Tailwind CSS plugin
- **RTK** (Rust Token Killer) for token-optimized CLI output

## Database
- SQLite in development
- In-memory SQLite for tests
