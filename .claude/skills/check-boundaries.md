# Skill: check-boundaries

Checks all module import boundaries and reports violations. Run this before any PR.

## Usage

```
check module boundaries
```

or

```
check boundaries in the [module-name] module
```

## What this skill does

Runs the import boundary lint check and formats the output so violations are easy to act on.

```bash
pnpm lint:boundaries
```

## How to read the output

A violation looks like:

```
ERROR: Boundary violation in src/modules/indiana/features/scan-qr/scan-qr.handler.ts
  Line 3: import { TenantEntity } from '../../identity/domain/tenant.entity'
  ✗ Indiana module must not import from identity/domain/ (internal)
  ✓ Allowed: import from identity/index.ts only
```

## How to fix violations

**Type 1 — importing internal types across modules:**
Replace the import with the type from the module's public `index.ts`.
If the type isn't exported from `index.ts`, that's intentional — use a DTO or value object from `src/shared/` instead, or discuss with the team whether the `index.ts` should export it.

**Type 2 — circular dependency:**
Two modules importing from each other means one of them should be in `src/shared/` or the dependency direction is wrong. Escalate to the lead architect.

**Type 3 — importing from wrong layer:**
E.g. a domain entity importing from an infrastructure adapter. The dependency direction is inverted — move the shared type to the domain layer or create a port interface.

## Enforcement

The boundary check also runs automatically on every PR via GitHub Actions. A failing boundary check blocks merge. There are no exceptions to this rule.
