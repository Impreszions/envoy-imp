# Skill: add-domain-event

Adds a new typed event schema to `src/shared/events/` following the ENVOY event schema convention.

## Usage

```
add a domain event for [domain].[action]
```

Example: "add a domain event for hunt.paused"

## ⚠️ Before running this skill

Check with the team that this event doesn't already exist and that no one else is adding it at the same time. Changes to `src/shared/` require team awareness. See `src/shared/CLAUDE.md`.

## What this skill generates

For an event `{domain}.{action}` (e.g. `hunt.paused`):

**File:** `src/shared/events/{domain}-{action}.event.ts`

```typescript
/**
 * Published when: [describe the business trigger]
 * Publisher: {Module} module
 * Consumers: [list expected consumers]
 */
export interface {Domain}{Action}Event {
  readonly eventType: '{domain}.{action}';
  readonly eventId: string;        // UUID — used for idempotency by consumers
  readonly occurredAt: Date;
  readonly tenantId: string;       // always present — all events are tenant-scoped
  // add domain-specific fields below:
}

export const {DOMAIN}_{ACTION}_EVENT = '{domain}.{action}' as const;
```

**Also update:** `src/shared/events/index.ts` — add the export for the new event.

## Rules

1. Event type strings are always `domain.action` in lowercase dot notation
2. `eventId` (UUID) and `occurredAt` (Date) are required on every event
3. `tenantId` is required on every event — all events are tenant-scoped
4. Events are immutable interfaces — no classes, no methods
5. The `eventType` field uses a literal type so TypeScript can narrow on it
6. Add a JSDoc comment explaining: when the event is published, which module publishes it, and which modules are expected to consume it
