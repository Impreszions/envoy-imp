# Billing Module — Claude Code Context

**Module path:** `src/modules/billing/`
**Public contract:** `src/modules/billing/index.ts`

---

## Module Scope

The Billing module owns **everything related to what clients can access and what they pay**. It is the single source of truth for entitlements. Every gated action in every other module routes through this module's `isAllowed()` check.

**This module owns:**
- Plan definitions and entitlement checks
- Stripe integration (subscriptions, charges, webhooks)
- Usage metering (real-time consumption tracking)
- Subscription lifecycle (Trial → Active → Past-due → Cancelled)
- Invoice generation for B2B tenants

**This module does NOT own:**
- User identity (→ Identity)
- Notification delivery (→ Platform) — it emits events, Platform handles delivery

---

## Allowed Dependencies

```
Billing depends on: Shared, Identity (SYNC)
Billing listens to: Platform, Indiana, Ambassadors (ASYNC via event bus)
Nothing calls Billing SYNC except: Indiana (entitlement gate), Ambassadors (entitlement gate), Platform
```

---

## Feature Slices

```
features/
├── check-entitlement/    ← isAllowed(tenantId, action) — the gate used everywhere
├── manage-plan/          ← Plan definitions, feature flags, quota management
├── process-payment/      ← Stripe charge initiation, webhook handling
├── manage-subscription/  ← Lifecycle state machine, trial management, cancellation
├── meter-usage/          ← Event bus consumer, real-time counter updates
└── generate-invoice/     ← PDF invoice generation for B2B tenants
```

---

## Domain Glossary

| Term | Definition |
|------|-----------|
| **Plan** | A subscription tier. Defines feature access, limits, and pricing. |
| **Entitlement** | Whether a specific tenant is allowed to perform a specific action right now. |
| **Subscription** | A tenant's current active plan relationship. Has a state and billing period. |
| **UsageRecord** | A single metered consumption event (e.g. one ambassador interaction). |
| **Quota** | A numeric limit defined by a Plan (e.g. 500 ambassador interactions/month). |
| **Invoice** | A PDF billing document for B2B tenants. Contains itemised line items. |

---

## Key Business Rules

1. **`isAllowed()` is called before every gated action in every module.** It checks Valkey first (60s TTL), falls back to PostgreSQL, and caches the result.
2. **Stripe is the source of truth for payment state.** ENVOY never stores raw card data. Subscription state is updated via Stripe webhooks, not via API polling.
3. **Usage metering is async and never blocks a user action.** The event bus consumer records usage after the fact. It does not gate access in real time (entitlements do that).
4. **B2C users get a personal pseudo-tenant.** Billing treats them the same as B2B single-seat tenants.
5. **Past-due subscriptions restrict access but do not delete data.** Entitlement checks return false for non-core features. Core access (login, profile) is preserved.

---

## Entitlement Cache Pattern

```typescript
// Check Valkey first:
const cached = await valkey.get(`t:${tenantId}:entitlement:${action}`);
if (cached) return cached === 'true';

// Miss: query PostgreSQL, cache result
const allowed = await db.checkEntitlement(tenantId, action);
await valkey.setex(`t:${tenantId}:entitlement:${action}`, 60, String(allowed));
return allowed;
```

Cache TTL is 60 seconds. Plan upgrades take effect within 60 seconds.

---

## Public API Surface (index.ts exports)

```typescript
export type { PlanId, SubscriptionId, EntitlementAction }
export { CheckEntitlementQuery }   // used by Indiana, Ambassadors, Platform
```
