# Shared Module — Claude Code Context

**Module path:** `src/shared/`

---

## Module Scope

The Shared module is the **kernel** of the platform. It contains the primitives that all other modules use — value objects, typed event schemas, error types, and utility types. It has no business logic of its own.

**This module owns:**
- Domain value objects (`TenantId`, `UserId`, `Money`, `Email`, etc.)
- Typed cross-module event schemas (`HuntCompletedEvent`, `TenantCreatedEvent`, etc.)
- Error hierarchy (`DomainError`, `ApplicationError`, `InfrastructureError`)
- Shared utility types and type guards

**This module does NOT own:**
- Any feature logic
- Any infrastructure adapters
- Any module-specific types

---

## Structure

```
src/shared/
├── domain/
│   ├── tenant-id.value-object.ts
│   ├── user-id.value-object.ts
│   ├── money.value-object.ts
│   └── email.value-object.ts
├── events/
│   ├── hunt-completed.event.ts
│   ├── clue-completed.event.ts
│   ├── ambassador-activated.event.ts
│   ├── tenant-created.event.ts
│   ├── payment-received.event.ts
│   └── payment-failed.event.ts
├── errors/
│   ├── domain.error.ts
│   ├── application.error.ts
│   └── infrastructure.error.ts
└── utils/
    └── type-guards.ts
```

---

## Critical Rule

**Changes to `src/shared/` require team review before merging.** A change here ripples into every module. Two developers adding conflicting event schemas on the same day creates a broken build for everyone.

Before touching this directory: message the team.

---

## Event Schema Convention

```typescript
// Every event must have:
export interface HuntCompletedEvent {
  readonly eventType: 'hunt.completed';  // literal type
  readonly eventId: string;              // UUID, for idempotency
  readonly occurredAt: Date;
  readonly tenantId: string;
  readonly sessionId: string;
  readonly huntId: string;
  readonly playerId: string;
  readonly finalScore: number;
}
```

Event types are lowercase dot-separated strings: `domain.action` (e.g. `hunt.completed`, `clue.unlocked`).
