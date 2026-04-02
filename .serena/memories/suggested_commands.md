# Suggested Commands

## Development Server
```bash
composer dev                    # Start all services (server, queue, pail logs, vite) concurrently
```

## PHP / Backend
```bash
rtk php artisan serve           # Start Laravel dev server
rtk php artisan migrate         # Run migrations
rtk php artisan migrate:fresh --seed  # Reset DB and seed
rtk php artisan make:model X -m       # Create model with migration
rtk php artisan make:controller X     # Create controller
rtk php artisan tinker          # REPL
rtk php artisan route:list      # List all routes
```

## Testing
```bash
rtk php artisan test            # Run all Pest tests
rtk php artisan test --filter=X # Run specific test
composer test                   # Lint check + run tests
```

## Linting & Formatting (PHP)
```bash
composer lint                   # Fix PHP code style (Pint, Laravel preset)
composer test:lint              # Check PHP code style without fixing
```

## Linting & Formatting (Frontend)
```bash
bun run lint                    # ESLint fix
bun run format                  # Prettier format resources/
bun run format:check            # Prettier check
bun run types                   # TypeScript type check (tsc --noEmit)
```

## Build
```bash
bun run build                   # Vite production build
bun run dev                     # Vite dev server with HMR
```

## Package Management
```bash
composer require <pkg>          # Add PHP dependency
composer require --dev <pkg>    # Add PHP dev dependency
bun add <pkg>                   # Add JS dependency
bun add -d <pkg>                # Add JS dev dependency
```

## Git (use rtk prefix)
```bash
rtk git status
rtk git diff
rtk git log
rtk git add <files> && rtk git commit -m "msg"
```

## RTK Token Savings
Always prefix commands with `rtk` for reduced token output. See CLAUDE.md for full RTK reference.
