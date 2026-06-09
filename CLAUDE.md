# ENVOY Platform — Claude Code Root Context

> This file is the primary context document for Claude Code on the ENVOY platform.
> Read this first. Read the module-specific CLAUDE.md files before working in any module.
> All decisions documented here are final unless an ADR explicitly supersedes them.

---

## What is ENVOY?

ENVOY is a **multi-product, multi-tenant, AI-native SaaS platform** built in Kuala Lumpur, Malaysia.

**Two products:**
- **Indiana** — gamification treasure hunt application. GPS, QR codes, photo submissions, digital puzzles. Mobile-first (React Native + Expo). B2B corporate team-building and B2C consumer hunts.
- **Digital Ambassadors** — AI office automation agents. Clients browse a catalogue, configure agents within guardrails, deploy them to staff, and manage them via a dashboard.

**Two client types:**
- **B2B tenants** — companies with staff hierarchies. Require SSO/SAML. Billed per organisation.
- **B2C consumers** — individual users. Social OAuth or email auth. Personal subscriptions.

**PDPA 2024 compliance** is a hard architectural constraint. All production Malaysian user data must remain in-country (AWS `ap-southeast-5` or equivalent KL-native cloud).

---

## Architecture — The Three Decisions

Every line of code on this codebase follows three architectural decisions. They are non-negotiable.

### Decision 1: Modular Monolith

ENVOY is a **single deployable modular monolith** — not microservices. One repository, one deploy pipeline, seven modules with enforced boundaries.

**Why:** Claude Code and AI agents work best with a complete codebase in context. Microservices fragment context across repositories and introduce distributed systems overhead before v1 ships.

**Exit ramp:** Modules are microservice-ready. Any module can be extracted into a standalone service by swapping its infrastructure adapters to HTTP clients — one pipeline change, zero application code changes.

### Decision 2: Clean Architecture + Vertical Slice Architecture (VSA)

Inside each module, the **four clean architecture layers** apply:

```
Domain (innermost) → Application → Infrastructure → Presentation (outermost)
```

Within each layer, code is organised by **feature slice**, not by layer type:

```
modules/indiana/features/scan-qr/
  ├── scan-qr.controller.ts      ← Presentation
  ├── scan-qr.handler.ts         ← Application
  ├── qr-token.value-object.ts   ← Domain
  ├── qr-scan.repository.ts      ← Infrastructure
  └── scan-qr.spec.ts            ← Tests
```

**Why:** A developer or AI agent navigating any feature reads one directory and finds everything. No cross-directory hunting.

### Decision 3: AI as Infrastructure

LLM calls, vector stores, and MCP adapters are **infrastructure adapters** — never domain logic. The domain never knows which AI provider is running. Prompts are versioned files, never inline strings.

---

## The Seven Modules

| Module | Path | Owns | Depends On |
|--------|------|------|-----------|
| **Shared** | `src/shared/` | Value objects, typed events, error hierarchy | Nothing |
| **Identity** | `src/modules/identity/` | Auth, tenants, RBAC, SSO | Shared |
| **Platform** | `src/modules/platform/` | Profiles, notifications, media, search, analytics | Shared, Identity |
| **Indiana** | `src/modules/indiana/` | Hunts, clues, GPS, QR, submissions, gamification | Shared, Identity, Platform |
| **Ambassadors** | `src/modules/ambassadors/` | AI agents, MCP, memory, guardrails | Shared, Identity, Platform |
| **Billing** | `src/modules/billing/` | Plans, entitlements, payments, invoices | Shared, Identity |
| **Gateway** | `src/modules/gateway/` | API routing, rate limiting, WebSocket | All modules |

### Dependency rules

- **SYNC** (direct function call): only allowed along the dependency chain above
- **ASYNC** (event bus only): Indiana → Billing, Ambassadors → Billing, Platform → Billing
- **NEVER**: no module imports from another module's internal directories
- **ONLY**: `modules/X/index.ts` is the public contract — the only legal import surface

```
Shared ← Identity ← Platform ← Indiana    → (ASYNC) → Billing
                              ← Ambassadors → (ASYNC) → Billing
                    Gateway can call all modules (SYNC)
```

---

## Module Boundary Rule — Enforced in CI

```
# This is a BUILD ERROR — never do this:
import { HuntEntity } from '../indiana/domain/hunt.entity';  // ❌

# This is correct — import only from the public index:
import { HuntSummary } from '../indiana';  // ✅ (from index.ts)
```

**CI enforcement:** The boundary lint check runs on every PR. A violation fails the build. There are no exceptions.

---

## Clean Architecture Dependency Rule

Dependencies must point **inward only**:

```
# WRONG — infrastructure importing into domain:
import { Repository } from 'typeorm';  // in a domain entity ❌

# WRONG — domain importing from infrastructure:
import { QdrantClient } from '@qdrant/js-client-rest';  // in application handler ❌

# CORRECT — infrastructure implements a domain port:
// domain/ports/vector-store.port.ts defines the interface
// infrastructure/vector/qdrant.adapter.ts implements it ✅
```

---

## Technology Stack — Quick Reference

| Layer | Technology | Notes |
|-------|-----------|-------|
| Language | TypeScript 5 | Everywhere — server, web, mobile |
| Server runtime | Node.js 22 LTS | |
| Backend framework | NestJS + Fastify adapter | Modular DI maps to architecture |
| Web portals | Next.js 15 + React 19 | B2C, B2B, Admin |
| Mobile | React Native + Expo | Indiana only |
| Primary DB | PostgreSQL 16 + PostGIS | Drizzle ORM, RLS multi-tenancy |
| Cache | Valkey (Redis fork) | Sessions, leaderboards, rate limits |
| Vector store | Qdrant | Ambassador RAG, per-tenant namespaces |
| Object storage | Cloudflare R2 | Zero egress, CDN-backed |
| Event bus | Valkey Streams → Kafka at scale | BullMQ for job queues |
| LLM | Anthropic API (Claude Sonnet) | Via Vercel AI SDK adapter |
| MCP | MCP TypeScript SDK | Agent tool integrations |
| Auth | Auth.js v5 + samlify + jose | Email, social OAuth, SSO/SAML |
| Payments | Stripe | Subscriptions, metered billing |
| Infra | Docker → Kubernetes (Stage 3) | Terraform IaC, GitHub Actions CI/CD |
| Observability | OTel + Grafana + Loki + Langfuse | AI traces via Langfuse |
| Monorepo | pnpm workspaces + Turborepo | Biome for lint/format |
| Testing | Vitest + Playwright | Unit per slice, E2E per flow |

---

## Build & Run Commands

```bash
# Install dependencies
pnpm install

# Start local data services (Postgres + PostGIS, Valkey, Qdrant)
docker compose up -d

# Apply database migrations
pnpm migrate:dev

# Start all apps in dev/watch mode
pnpm dev

# Run all tests
pnpm test

# Run tests for affected modules only (use in development)
pnpm test --filter=affected

# Lint check (Biome)
pnpm lint

# Type check
pnpm typecheck

# Boundary lint (module import rules)
pnpm lint:boundaries

# Build all packages
pnpm build
```

---

## Multi-Tenancy — The Core Pattern

Every data operation must be tenant-scoped. This is not optional.

```typescript
// Every DB query includes tenant_id:
WHERE tenant_id = :tenantId

// Every Valkey key is prefixed:
t:{tenantId}:feature:key

// Every R2 object path is prefixed:
/{tenantId}/{resourceType}/{objectId}

// Every Qdrant query filters by namespace:
collection: `tenant_${tenantId}`
```

The API Gateway extracts `tenant_id` from the JWT and injects it as `X-Tenant-Id` on every downstream request. Services read from the header — they never re-validate the JWT.

---

## Anti-Patterns — Never Do These

```typescript
// ❌ Domain logic in a controller
@Post('/hunts')
async create(@Body() dto: CreateHuntDto) {
  if (dto.clues.length === 0) throw new Error('Need clues'); // business rule = domain layer
}

// ❌ Direct DB access outside infrastructure layer
@Injectable()
export class HuntApplicationService {
  constructor(private db: DrizzleDatabase) {} // ❌ app layer has no business knowing about Drizzle
}

// ❌ Inline LLM prompt string
const response = await llm.complete('You are an HR assistant. Answer: ' + userMessage); // ❌

// ❌ Cross-module internal import
import { TenantEntity } from '../identity/domain/tenant.entity'; // ❌

// ❌ any type in domain or application layers
function processHunt(hunt: any): any {} // ❌

// ❌ Prompt inline in code
const systemPrompt = `You are a helpful assistant...`; // ❌ use prompts/ directory
```

---

## Current Build Status

**Infrastructure stages:**
- **Stage 1a/1b** (current): Windows + Docker Desktop / WSL2 — local dev, zero cloud spend
- **Stage 2** (next): Contabo Singapore VPS (~$35–60/mo) — staging, Docker Compose, synthetic data only
- **Stage 3** (Phase 4 end): Production KL cloud — AWS/Azure/Alibaba decision pending

**Build roadmap:**
- Phase 0 (Week 1): Foundation — monorepo, CLAUDE.md files, Shared module, CI
- Phase 1 (Weeks 2–4): Identity + Gateway — all 4 auth flows, RBAC, API gateway
- Phase 2 (Weeks 5–6): Platform core + Billing foundation
- Phase 3 (Weeks 7–12): Indiana — full product, slice by slice, mobile app
- Phase 4 (Weeks 13–20): Ambassadors — AI agent product, MCP, RAG, guardrails
- Phase 5 (Ongoing): Hardening — observability, invoicing, admin tools, load testing

---

## Key Decisions Still Open

| Decision | Status | Target |
|----------|--------|--------|
| Production cloud provider (AWS vs Azure vs Alibaba) | **Pending** | End of Phase 4 |
| Data model design (all modules) | **Not started** | Phase 0 |
| API contract design (OpenAPI specs) | **Not started** | Phase 1 |
| Mobile app framework (React Native confirmed; Expo SDK version) | **Pending** | Phase 3 |

---

## Where to Find Things

| Need | Location |
|------|----------|
| Full architecture reference | `docs/ENVOY-ARCHITECTURE.md` |
| Interactive system diagram | `docs/architecture-diagram.html` |
| Full platform reference (HTML) | `docs/platform-reference.html` |
| Architecture Decision Records | `docs/adr/` |
| Module-specific context | `src/modules/{module}/CLAUDE.md` |
| Shared event schemas | `src/shared/events/` |
| Ambassador prompt files | `src/modules/ambassadors/prompts/` |
| Claude Code skills | `.claude/skills/` |

---

## Session Continuity Note

This codebase was designed through an extended architecture session. The full design history, all decisions, and all rationale are documented in:
- `docs/ENVOY-ARCHITECTURE.md` — the canonical reference
- `docs/adr/` — individual decision records

When continuing architecture or implementation work, read the relevant module's `CLAUDE.md` before generating any code. When uncertain about a boundary or dependency, the module dependency table in this file is the authority.
