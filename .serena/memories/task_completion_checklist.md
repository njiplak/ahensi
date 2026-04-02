# Task Completion Checklist

After completing any code change, run through these checks:

## Backend Changes
1. `composer lint` — Fix PHP style (Pint, Laravel preset)
2. `composer test:lint` — Verify style passes
3. `rtk php artisan test` — Run all tests
4. If migrations changed: verify `rtk php artisan migrate` works cleanly

## Frontend Changes
1. `bun run types` — TypeScript type check
2. `bun run lint` — ESLint fix
3. `bun run format` — Prettier format
4. `bun run build` — Verify production build succeeds

## Both
1. Verify the app works: `composer dev` and test manually if applicable
2. Check for type-safe route imports if routes changed (Wayfinder)

## Before Committing
- Ensure no `.env`, credentials, or secrets are staged
- Use `rtk git status` and `rtk git diff` to review
- Follow the project's commit style from `rtk git log`
