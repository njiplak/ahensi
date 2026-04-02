# Code Style & Conventions

## PHP
- **Formatter**: Laravel Pint with `laravel` preset
- **Naming**: PSR-4 autoloading, Laravel conventions (PascalCase classes, camelCase methods, snake_case DB columns)
- **Architecture**: Contract (interface) → Service (implementation) pattern. All domain logic goes through services, not controllers.
- **Controllers**: Thin controllers that delegate to injected contracts. Organized in domain subdirectories.
- **Form Requests**: Dedicated request classes for validation (e.g., `ProjectRequest`, `TaskRequest`)
- **Models**: Flat in `app/Models/`, use Eloquent conventions
- **RBAC**: Spatie laravel-permission for roles and permissions
- **File uploads**: Spatie Media Library
- **Query filtering/sorting**: Spatie Query Builder

## TypeScript / React
- **Strict TypeScript** with `noImplicitAny: false`
- **Path alias**: `@/*` maps to `resources/js/*`
- **ESLint rules**:
  - `consistent-type-imports` enforced (use `import type` for type-only imports)
  - `no-explicit-any` off
  - React prop-types off (TypeScript handles this)
- **Prettier**: with Tailwind CSS plugin for class sorting
- **Components**: shadcn/ui pattern (Radix primitives + CVA + tailwind-merge)
- **Routing**: Laravel Wayfinder generates type-safe route helpers
- **State management**: Inertia.js page props (no client-side state library)

## File Organization
- One domain = one directory in Controllers, Services, Contracts
- Route files split by domain under `routes/web/`
- Frontend pages mirror backend route structure
