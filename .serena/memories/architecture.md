# Architecture & Code Structure

## Backend Architecture (Contract-Service Pattern)

The backend uses a **Contract (Interface) → Service (Implementation)** pattern, bound via `ContractProvider`.

```
app/
├── Contract/          # Interfaces (one per domain)
│   ├── BaseContract.php       # CRUD interface (all, find, create, update, destroy, etc.)
│   ├── {Domain}/              # Domain-specific contracts extending or alongside BaseContract
├── Service/           # Implementations
│   ├── BaseService.php        # Generic CRUD with Spatie QueryBuilder, pagination, media handling
│   ├── {Domain}/              # Domain-specific services extending BaseService
├── Http/
│   ├── Controllers/{Domain}/  # One controller per domain, uses contract injection
│   ├── Requests/              # Form request validation classes
│   ├── Middleware/             # Inertia, appearance handling
├── Models/            # Eloquent models (no subdirectories)
├── Providers/
│   ├── AppServiceProvider.php
│   ├── ContractProvider.php   # Binds all contracts to services
├── Utils/
│   └── WebResponse.php        # Standardized response helper
├── Mail/              # Mailable classes (OTP)
```

## Frontend Architecture

```
resources/js/
├── app.tsx            # Inertia app bootstrap
├── ssr.tsx            # SSR entry point
├── components/        # Reusable UI components (shadcn/ui pattern)
├── layouts/           # Page layouts
├── pages/             # Inertia pages (mapped to routes)
├── hooks/             # Custom React hooks
├── actions/           # Server actions / form handlers
├── routes/            # Generated route helpers (Wayfinder)
├── wayfinder/         # Wayfinder generated files
├── lib/               # Utility functions
├── types/             # TypeScript type definitions
```

## Route Organization

Routes are split into domain-specific files under `routes/web/`:
```
routes/
├── web.php            # Main route file (includes domain files)
├── web/
│   ├── auth.php, client.php, project.php, task.php, invoice.php, ...
│   ├── public-invoice.php, public-proposal.php  # Public-facing routes
```

## Domain Modules
Lead → Client → Proposal → Project → Task/Milestone → Time Entry → Expense → Invoice

Supporting: Team, Service, ProposalTemplate, Settings (Roles, Permissions)
