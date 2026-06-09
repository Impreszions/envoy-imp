# ENVOY Platform — Architecture Reference

> **Version:** 1.0 · **Date:** June 2026 · **Status:** Internal · Confidential

## Table of Contents

1. [Architecture Thesis](#1-architecture-thesis)
2. [Core Principles](#2-core-principles)
3. [Modular Monolith Structure](#3-modular-monolith-structure)
4. [Module Dependency Map](#4-module-dependency-map)
5. [Clean Architecture Layers](#5-clean-architecture-layers)
6. [Vertical Slice Architecture](#6-vertical-slice-architecture)
7. [Codebase Layout](#7-codebase-layout)
8. [Indiana Module](#8-indiana-module)
9. [Ambassadors Module](#9-ambassadors-module)
10. [Identity & Auth Module](#10-identity--auth-module)
11. [Billing & Subscriptions Module](#11-billing--subscriptions-module)
12. [Data Architecture](#12-data-architecture)
13. [AI Layer Architecture](#13-ai-layer-architecture)
14. [Multi-Tenancy Model](#14-multi-tenancy-model)
15. [Key Data Flows](#15-key-data-flows)
16. [Technology Stack](#16-technology-stack)
17. [Hosting Options — Malaysia](#17-hosting-options--malaysia)
18. [Development Stages](#18-development-stages)
19. [Multi-Developer Team Workflow](#19-multi-developer-team-workflow)
20. [Claude Code Setup](#20-claude-code-setup)
21. [Risks & Mitigations](#21-risks--mitigations)
22. [Build Roadmap](#22-build-roadmap)

---

## 1. Architecture Thesis

ENVOY is a **multi-product, multi-tenant, AI-native platform** with two distinct product surfaces:

- **Indiana** — gamification treasure hunt application (mobile-first)
- **Digital Ambassadors** — AI office automation agents (catalogue → configure → deploy → manage)

It serves two client types simultaneously: B2B company tenants with hierarchical staff workspaces, and individual B2C consumers.

### The central architectural decision

> ENVOY is built as a **single deployable modular monolith** — not microservices.

Module boundaries are enforced at the compiler and linter level, not by network. This provides the organisational clarity of microservices at a fraction of the operational cost, and is specifically optimised for AI-assisted development with Claude Code.

### Why not microservices?

Microservices fragment codebase context across repositories. Claude Code and similar agentic tools work within bounded context windows — a monolith with clear module boundaries gives agents a complete, coherent picture of any feature without context-switching between services. You also eliminate distributed tracing complexity, network latency, and cross-service transaction management before v1 ships.

> **Note:** 42% of organisations are actively consolidating microservices back into modular monoliths in 2026, citing AI agent compatibility as a primary reason.

### The extraction exit ramp

Modules are designed with extraction in mind. If Indiana needs independent scaling at 10× load, it can be extracted as a standalone deployable with a single pipeline change — because domain boundaries are already enforced in code. The rule: build modular, scale by extraction only when a specific module has a **proven, measured** bottleneck.

---

## 2. Core Principles

Every line of code — human-written or AI-generated — must follow these six rules.

| # | Principle | Rule |
|---|-----------|------|
| 1 | **Dependency rule** | Source code dependencies must only point inward, toward the domain. Infrastructure, frameworks, and AI adapters depend on the domain; the domain depends on nothing external. |
| 2 | **Tenant isolation first** | Every query, every data write, every AI call is scoped to a `tenant_id`. Cross-tenant data access is architecturally impossible — not just policy. Three independent layers must all fail simultaneously for a leak. |
| 3 | **Vertical slice by feature** | Code is co-located by feature, not by layer. A feature's command, query, handler, validator, and tests all live in the same directory. |
| 4 | **AI as infrastructure** | LLM calls, vector stores, and agent runtimes are infrastructure adapters — not domain logic. Swapping LLM providers never touches business rules. Prompts are versioned files, never inline strings. |
| 5 | **Async by default** | Side effects (notifications, analytics, billing events) are published to the event bus. A slow notification service cannot make a hunt session fail. |
| 6 | **Fail safely** | Ambassador LLM failures fall back to safe canned responses. Payment failures suspend — never silently swallow. Hunt session state is durable against connectivity loss. |

---

## 3. Modular Monolith Structure

ENVOY comprises **seven modules**, each representing a bounded domain context. Modules communicate only through defined public contracts — never by directly importing internal types. Boundary violations fail the CI build.

| Module | Path | Domain Responsibility | Type |
|--------|------|-----------------------|------|
| **Platform** | `src/modules/platform/` | Shared services for all modules: user profiles, notifications, content, media, search, analytics | core |
| **Identity** | `src/modules/identity/` | All authentication and authorisation: multi-provider auth, tenant management, RBAC, SSO/SAML | security |
| **Indiana** | `src/modules/indiana/` | The gamification treasure hunt product: hunt lifecycle, clues, GPS, QR codes, photo submissions, gamification, teams | product |
| **Ambassadors** | `src/modules/ambassadors/` | Digital AI agent products: catalogue, configuration, agent runtime, MCP integrations, memory, guardrails | product + AI |
| **Billing** | `src/modules/billing/` | Subscriptions, payments, plan entitlements, usage metering, invoice generation | commerce |
| **Gateway** | `src/modules/gateway/` | API entry point: routing, rate limiting, tenant context injection, WebSocket management | edge |
| **Shared** | `src/shared/` | Cross-cutting primitives: value objects, typed event schemas, error hierarchy, utility types | kernel |

### Module boundary rule

> Module A can **never** import from `modules/B/internal/`. It can only consume what module B explicitly exports via `modules/B/index.ts`. A boundary violation **fails the build**. Cross-module side effects happen via the event bus only — never via direct function call.

---

## 4. Module Dependency Map

`SYNC` = direct function call (same process). `ASYNC` = event bus only. Blank = no dependency allowed.

| Caller ↓ / Dependency → | Shared | Identity | Platform | Indiana | Ambassadors | Billing | Gateway |
|--------------------------|--------|----------|----------|---------|-------------|---------|---------|
| **Shared** | — | | | | | | |
| **Identity** | SYNC | — | | | | | |
| **Platform** | SYNC | SYNC | — | | | | |
| **Indiana** | SYNC | SYNC | SYNC | — | | ASYNC | |
| **Ambassadors** | SYNC | SYNC | SYNC | | — | ASYNC | |
| **Billing** | SYNC | SYNC | ASYNC | | | — | |
| **Gateway** | SYNC | SYNC | SYNC | SYNC | SYNC | SYNC | — |

---

## 5. Clean Architecture Layers

Each module applies clean architecture internally. Any developer or AI agent navigating any module will find the same four-layer structure.

### Layer 1 — Domain (innermost)

- Entities, Value Objects, Domain Events, Domain Services, Aggregates, Repository Interfaces
- **Zero external dependencies.** Pure business logic. No framework imports. Fully unit-testable in isolation.
- The domain never knows which database, LLM, or framework is running.

### Layer 2 — Application (use cases)

- Command Handlers, Query Handlers, Use-Case Orchestrators, Application Services, Input/Output DTOs, Port Interfaces
- Depends only on Domain. Orchestrates domain objects.
- Defines **ports** (interfaces) that infrastructure must implement. No direct framework or DB imports.

### Layer 3 — Infrastructure (adapters)

- Repository Implementations, LLM Adapters, Vector Store Adapters, MCP Adapters, Payment Adapters, Email/Push Adapters, Cache Adapters, Event Bus Publisher
- Implements the ports defined in Application.
- **Swapping LLM providers, payment processors, or databases = swap this layer only.**

### Layer 4 — Presentation (outermost)

- HTTP Controllers, WebSocket Handlers, Request Validators, Response Serialisers, Route Definitions, OpenAPI Annotations
- Maps HTTP/WebSocket to use-case calls. Contains **zero business logic**.
- Depends on Application layer only. Thin translation layer.

---

## 6. Vertical Slice Architecture

Within each module, code is organised by **feature (vertical slice)**, not by layer. Every slice contains all four layers needed to implement one capability end-to-end.

**Example — five Indiana slices across all layers:**

| Layer | JoinHunt | CompleteClue | ScanQR | SubmitPhoto | ViewLeaderboard |
|-------|----------|--------------|--------|-------------|-----------------|
| **Presentation** | `POST /hunts/:id/join` | `POST /clues/:id/complete` | `POST /qr/validate` | `POST /submissions` | `GET /leaderboard WS` |
| **Application** | `JoinHuntHandler` | `CompleteClueHandler` | `ValidateQRHandler` | `SubmitPhotoHandler` | `LeaderboardQuery` |
| **Domain** | `HuntSession entity` | `Clue + ClueAnswer` | `QRToken value obj` | `Submission entity` | `Leaderboard model` |
| **Infrastructure** | `SessionRepo + Cache` | `ClueRepo + EventBus` | `QRStore + GeoSvc` | `MediaSvc + AI Mod` ✦ | `Cache sorted set` |

> **Why this matters for Claude Code:** When you ask Claude Code to implement "photo submission", it reads one directory: `indiana/features/submit-photo/`. Every file needed — controller, handler, domain entity, infra adapter, tests — is right there. No cross-directory hunting. This is the single biggest productivity multiplier for AI-assisted development.

---

## 7. Codebase Layout

```
envoy/
├── CLAUDE.md                         # Root context for Claude Code (write first)
├── .claude/
│   └── skills/                       # Reusable Claude Code agent workflows (committed to Git)
├── apps/
│   ├── web-portal/                   # B2C + B2B tenant portals (Next.js 15)
│   ├── admin-console/                # Internal ENVOY team CMS and admin
│   └── indiana-mobile/               # React Native + Expo mobile app
├── src/
│   ├── modules/
│   │   ├── identity/
│   │   │   ├── CLAUDE.md             # Module-scoped AI context
│   │   │   ├── domain/
│   │   │   ├── application/
│   │   │   ├── infrastructure/
│   │   │   ├── presentation/
│   │   │   ├── features/
│   │   │   │   ├── login-email/
│   │   │   │   ├── login-social/
│   │   │   │   ├── login-sso/
│   │   │   │   ├── register/
│   │   │   │   └── manage-tenant/
│   │   │   └── index.ts              # Public contract ONLY
│   │   │
│   │   ├── indiana/
│   │   │   ├── CLAUDE.md
│   │   │   ├── domain/
│   │   │   ├── features/
│   │   │   │   ├── create-hunt/
│   │   │   │   ├── join-hunt/
│   │   │   │   ├── complete-clue/
│   │   │   │   ├── scan-qr/
│   │   │   │   ├── submit-photo/     # AI slice: media upload + moderation
│   │   │   │   ├── view-leaderboard/
│   │   │   │   ├── manage-team/
│   │   │   │   └── complete-hunt/
│   │   │   └── index.ts
│   │   │
│   │   ├── ambassadors/
│   │   │   ├── CLAUDE.md
│   │   │   ├── infrastructure/
│   │   │   │   ├── llm/              # LLM adapter (provider-agnostic port)
│   │   │   │   ├── vector/           # Vector store adapter (Qdrant)
│   │   │   │   └── mcp/              # MCP tool adapters
│   │   │   ├── prompts/              # Versioned prompt files — NEVER inline strings
│   │   │   ├── features/
│   │   │   │   ├── browse-catalogue/
│   │   │   │   ├── activate-ambassador/
│   │   │   │   ├── configure-ambassador/
│   │   │   │   ├── send-message/     # Core agent interaction slice
│   │   │   │   ├── manage-memory/
│   │   │   │   └── view-analytics/
│   │   │   └── index.ts
│   │   │
│   │   ├── billing/
│   │   ├── platform/
│   │   └── gateway/
│   │
│   └── shared/
│       ├── domain/                   # TenantId, UserId, Money value objects
│       ├── events/                   # Typed cross-module event schemas
│       ├── errors/                   # Error hierarchy
│       └── utils/
├── infra/                            # Terraform IaC, Docker, CI/CD configs
├── docker-compose.yml                # Full local stack: Postgres, Valkey, Qdrant
├── docker-compose.staging.yml        # Contabo staging config
└── docs/
    ├── adr/                          # Architecture Decision Records
    └── api/                          # OpenAPI specifications
```

---

## 8. Indiana Module

Indiana is the gamification treasure hunt product. Players move through real-world locations, scan QR codes, use GPS, submit photos, and solve digital puzzles. **The ENVOY team authors all hunt content** — clients do not author hunts directly.

### Hunt Lifecycle

```
Draft → Published → Active → Completed → Archived
```

| State | Description |
|-------|-------------|
| **Draft** | Created by ENVOY team in Admin Console via Content Management |
| **Published** | Visible to eligible users/tenants based on entitlement check |
| **Active** | A player or team has a live session in progress |
| **Completed** | All clues finished, rewards calculated and issued |
| **Archived** | Closed to new sessions; full history preserved |

### Challenge Types

| Type | Mechanism |
|------|-----------|
| **GPS Proximity** | Mobile sends coordinates; Geo Service validates player within configured radius (e.g. 20m) |
| **QR Scan** | Camera scans signed token; QR Service validates and prevents replay attacks |
| **Photo Submission** | Media upload → AI moderation pass → optional ENVOY team review queue |
| **Digital Puzzle** | Text or image answer; tolerant matching or exact token check |

### Gamification Rules

- Points awarded per clue — configurable per hunt
- Speed bonus for completions under target time
- Hint penalty deducted from clue points
- Individual and team leaderboards (session or all-time)
- Completion rewards: prize codes, vouchers, certificates — extensible reward type registry

### Team Play

- Team created by B2B tenant admin (corporate events) or player with invite code
- All members share a single hunt session and clue progress state
- Any member can complete a challenge on behalf of the whole team
- In-hunt team chat via persistent WebSocket connection
- Teams scored and ranked against other teams in the same event

### Key Data Flow — Player Scans QR Code

```
1. Player aims camera → Mobile App reads QR → extracts signed token string
2. App sends POST /qr/validate with token + GPS coords
   → Gateway (JWT check, rate limit) → Indiana: ScanQR slice
3. QR Service verifies HMAC signature, confirms not replayed,
   checks token matches expected clue for this session
4. Geo Service validates GPS within configured radius (PostGIS ST_DWithin)
5. CompleteClue handler advances session state
   → emits clue.completed domain event to Message Bus
6. Gamification Engine consumes event
   → ZADD leaderboard sorted set in Valkey
7. WebSocket Gateway pushes updated leaderboard to all connected players
8. If final clue: Hunt Engine emits hunt.completed
   → Billing (metering), Notification (alert), Gamification (rewards)
      all react independently via event bus
```

---

## 9. Ambassadors Module

Digital Ambassadors is the AI agent product. The key architectural discipline: **LLM calls are infrastructure adapters**. The domain model — what an ambassador is, what it is permitted to do — is pure TypeScript with zero AI dependency.

### Client Journey

```
Browse catalogue → Activate → Configure → Deploy → Manage
```

| Step | Description |
|------|-------------|
| **Browse** | Discover ambassador types, capabilities, and pricing |
| **Activate** | Billing entitlement check → deployment record created → vector namespace provisioned |
| **Configure** | Adjust persona, connect MCP integrations, upload knowledge base documents |
| **Deploy** | Ambassador goes live, available to tenant staff or B2C user |
| **Manage** | View conversations, metrics, costs; pause, resume, reconfigure |

### Agent Runtime Loop

```
1. Receive message
2. Guardrails (input) — prompt injection check, scope classification
3. Memory Service — conversation history (Valkey) + RAG retrieval (Qdrant)
4. Context assembly — system prompt + KB chunks + history + message + tool schemas
5. LLM call (Claude Sonnet via Vercel AI SDK) — stream tokens via WebSocket
6. If tool call → MCP Layer executes → result injected → loop continues
7. Guardrails (output) — content safety, data leak scan
8. Memory Service stores turn → Ambassador Analytics records event
```

### MCP Integration

| Category | Description |
|----------|-------------|
| **Built-in tools** | Web search, document reader, calendar access, email (ENVOY-hosted) |
| **Tenant connections** | Slack, Google Workspace, HR systems (registered by tenant admin) |
| **Tool registry** | Per-ambassador allowed tool list — agent sees only permitted tools |
| **OAuth management** | Refresh tokens for external connections stored in Secret Management |
| **A2A routing** | Agent-to-Agent: one ambassador delegates to a specialist ambassador |

### Guardrails Model

| Layer | Function |
|-------|----------|
| **Input check** | Prompt injection detection, off-scope request classification — before LLM sees the message |
| **Scope enforcement** | Agent may only call tools within its configured permission set |
| **Output check** | Harmful content filter, confidential data leak detection |
| **Escalation** | Detects when human handoff is required; routes to configured target |
| **Audit** | All guardrail decisions logged to Ambassador Analytics |

### Key Data Flow — User Sends Message

```
1. User sends message → WebSocket Gateway (tenant_id from JWT)
2. Guardrails (input) — on fail: safe rejection returned, incident logged
3. Memory Service — Valkey (short-term) + Qdrant ANN search (RAG chunks)
4. Agent Runtime assembles context window:
   [system prompt] + [KB chunks] + [history] + [message] + [tool schemas]
5. LLM Adapter → Claude Sonnet streams tokens via WebSocket
   If tool call → MCP Layer executes → result injected → model continues
6. Guardrails (output) — clean response streamed to user
7. Memory Service stores turn
   Ambassador Analytics records: token count, tools, latency, cost, tenant_id
```

---

## 10. Identity & Auth Module

### Authentication Providers

| Provider | Used By | Protocol | Notes |
|----------|---------|----------|-------|
| **Email + Password** | B2C consumers, B2B staff without SSO | Custom (bcrypt) | Email verification, progressive lockout, optional TOTP MFA |
| **Social OAuth** | B2C consumers | OAuth 2.0 PKCE | Google, Apple, LinkedIn. Auto-link on email match. |
| **SSO / SAML** | B2B tenant staff | SAML 2.0 | Tenant admin configures IdP once. JIT provisioning. Group → role mapping. |
| **Service JWT** | Internal service calls | JWT RS256 | Short-lived tokens. Claims: `user_id`, `tenant_id`, `roles[]`, `scope[]` |

### JWT Claim Structure

Every JWT carries:
- `sub` — user_id
- `tid` — tenant_id (null for B2C personal accounts)
- `roles[]` — RBAC role array
- `scope[]` — permitted product scopes

The API Gateway validates the token and injects `X-Tenant-Id` and `X-User-Id` headers on every downstream request. **Internal services never re-validate tokens** — they trust gateway-injected headers.

### RBAC Roles

| Role | Access |
|------|--------|
| **Platform Admin** | ENVOY team only. Full access across all tenants. |
| **Tenant Admin** | Company administrator. Full access within their tenant only. |
| **Tenant Staff** | Company employee. Uses ambassadors, joins team hunts. Limited config. |
| **B2C Consumer** | Individual user. Personal subscription and ambassador usage. |
| **Player** | User in an active Indiana hunt session. Scoped hunt permissions. |

### Tenant Data Isolation

- All tenant-scoped tables: `tenant_id` as first column in composite primary key
- PostgreSQL row-level security: `tenant_id = current_setting('app.tenant_id')`
- Gateway sets DB session variable from JWT on every connection checkout
- Vector store embeddings namespaced by `tenant_id`
- MCP tool connections scoped to tenant — agents cannot access other tenants' tools
- B2C users get a personal pseudo-tenant — same isolation model, no org structure

---

## 11. Billing & Subscriptions Module

### Core Concepts

| Concept | Description | Affects |
|---------|-------------|---------|
| **Plans** | Subscription tiers: feature access, seat limits, ambassador slots, hunt access, API quotas | Both B2B and B2C |
| **Entitlements** | Real-time gate: `isAllowed(tenant_id, action)`. Cached in Valkey (60s TTL). | All modules |
| **Usage Metering** | Tracks consumption via Message Bus events. Feeds quota enforcement and overage billing. | Ambassadors, Indiana |
| **Payment Gateway** | Stripe integration. ENVOY stores only tokenised IDs — never raw card data. | B2B admins, B2C consumers |
| **Invoice Service** | PDF invoices for B2B: itemised, tax, PO numbers, multi-currency. | B2B tenants only |

### Entitlement Gate Flow

```
1. Feature handler extracts tenant_id from gateway-injected header
2. Calls Billing: isAllowed(tenant_id, 'indiana:join_hunt')
3. Entitlement checks Valkey (60s TTL) → if miss, queries PostgreSQL → caches
4. If allowed: proceed. If denied: return 403 PLAN_LIMIT_EXCEEDED → client shows upgrade prompt
5. Usage Metering records consumption event via Message Bus (async — does not block response)
```

### Subscription Lifecycle

```
Trial → Active → Past-due → Suspended → Cancelled
```

- Trial starts automatically on B2B tenant creation
- Stripe handles dunning (retry schedule)
- After 3 payment failures → past-due → Plan & Entitlement restricts access
- Tenant Admin notified via Notification Service

---

## 12. Data Architecture

### Five Specialist Data Stores

| Store | Technology | What Lives Here | Key Requirement |
|-------|-----------|-----------------|-----------------|
| **Primary DB** | PostgreSQL 16 | Users, tenants, hunts, clues, ambassador configs, subscriptions, invoices | ACID transactions. Row-level security. Read replicas for analytics. |
| **Cache** | Valkey (Redis fork) | Hunt sessions, JWT sessions, leaderboard sorted sets, rate-limit counters, entitlement cache | Atomic sorted set ops. TTL expiry. Pub/Sub for WS fanout. AOF persistence. |
| **Object Storage** | Cloudflare R2 | Hunt media, player submissions, QR codes, ambassador avatars, tenant docs, invoice PDFs | Zero egress fees. Presigned URLs. CDN delivery. |
| **Vector Store** | Qdrant | Ambassador KB embeddings, user preference embeddings, semantic search index | Per-tenant namespace isolation. ANN search with metadata filtering. |
| **Geospatial** | PostGIS (Postgres ext.) | Hunt clue GPS coordinates, boundary polygons | Fast proximity queries (ST_DWithin). Same DB cluster — no separate infra. |

### The Message Bus as a 6th Durable Layer

The Message Bus (Valkey Streams early stage → Kafka/Redpanda at scale) is also a durable data layer. Events are retained for 7 days. Services that were temporarily unavailable replay missed events on recovery — critical for Analytics, Usage Metering, and Notification Service.

### Multi-Tenancy Across All Stores

| Store | Isolation Mechanism |
|-------|---------------------|
| PostgreSQL | `WHERE tenant_id = :tid` on every query + RLS policy at DB level |
| Valkey | Key prefix `t:{tenant_id}:feature:key` — no exceptions |
| Cloudflare R2 | Path prefix `/{tenant_id}/{resource_type}/{object_id}` |
| Qdrant | Dedicated collection namespace per tenant |
| PostGIS | `tenant_id` column on all spatial tables |

---

## 13. AI Layer Architecture

AI capabilities appear in two places: the **Ambassadors module** (agent runtime) and as cross-cutting **AI infrastructure adapters** used by other modules (photo moderation in Indiana, semantic search in Platform). In both cases the pattern is identical — **AI is an infrastructure adapter implementing a port interface defined in the Application layer**.

### Four AI Layers

```
┌─────────────────────────────────────────────────────┐
│  AI Context Engineering (developer layer)           │
│  Root CLAUDE.md · Module CLAUDE.md files · Skills  │
│  Versioned prompt files                             │
└─────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────┐
│  Agent Runtime (ambassadors module — application)   │
│  Agentic loop · Context assembly · Tool handling   │
│  Response streaming · Guardrails pipeline           │
└─────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────┐
│  AI Infrastructure Adapters (infrastructure layer)  │
│  LLM Adapter · Embedding Adapter · Vector Adapter  │
│  MCP Client Adapter · AI Moderation Adapter         │
└─────────────────────────────────────────────────────┘
                          ↕
┌─────────────────────────────────────────────────────┐
│  AI Observability (cross-cutting)                   │
│  Langfuse prompt traces · Token cost attribution   │
│  Tool call audit log · LLM latency metrics          │
└─────────────────────────────────────────────────────┘
```

> **Key rule:** Changing the LLM provider = swap the Infrastructure adapter and configuration only. Zero domain or application changes required.

---

## 14. Multi-Tenancy Model

### Tenancy Model: Shared Schema, Row-Level Isolation

All tenants share the same database schema and application instances. Isolation is enforced via `tenant_id` on every data row, every cache key, every vector namespace, and every object storage path prefix.

This is the most cost-efficient model at early scale. Can migrate to schema-per-tenant later if a large enterprise tenant contractually demands it — application-level isolation already exists.

### Isolation Per Store

**PostgreSQL**
- All tenant-scoped tables: `tenant_id` as first column in composite PK
- RLS policy: `tenant_id = current_setting('app.tenant_id')`
- Gateway sets DB session variable from JWT on every connection checkout
- B2C users get a personal pseudo-tenant

**Valkey**
- All keys prefixed: `t:{tenant_id}:feature:key`
- Rate limit counters scoped per-tenant
- Ambassador sessions: `amb:{tenant_id}:{amb_id}:{user_id}:session`

**Qdrant**
- Dedicated collection namespace per tenant
- Provisioned on first ambassador activation
- Deleted on tenant offboarding (GDPR erasure)

**Cloudflare R2**
- Path structure: `/{tenant_id}/{resource_type}/{object_id}`
- Presigned URL generation enforces correct tenant prefix from JWT

---

## 15. Key Data Flows

### Flow 1 — B2B Company Signs Up and Onboards Staff

```
1. Company admin registers → Identity: Register → email confirmed
2. Identity: Manage Tenant provisions workspace → emits tenant.created
3. Billing consumes tenant.created → starts trial → Plan & Entitlement sets trial access
4. Admin optionally configures SSO → IdP linked → JIT provisioning enabled
5. Admin invites staff → staff register (or SSO on first login)
   → linked to tenant with Tenant Staff role
```

### Flow 2 — B2B Tenant Activates an Ambassador

```
1. Tenant Admin browses Ambassadors: Catalogue → selects type
2. Billing: Plan & Entitlement checked — plan allows activation?
   No → upgrade prompt. Yes → proceed.
3. Ambassadors: Activate → creates deployment record
   → provisions Qdrant vector namespace
   → sets up default MCP tool registry
4. Admin configures:
   - Uploads IT policy PDF → Memory Service embeds → Qdrant
   - Connects Slack → MCP Layer registers Slack MCP server
   - Sets persona name and tone
5. Ambassador goes live
   → Usage Metering begins tracking
   → Billing notified via ambassador.activated event
```

### Flow 3 — Monthly B2B Billing Cycle

```
1. Throughout month: Usage Metering records every interaction via Message Bus
2. Billing cycle closes → Subscription Service aggregates usage records
3. Payment Gateway (Stripe) charges base + overage
4. Stripe webhook confirms success → Subscription Service activates new period
5. Invoice Service generates PDF → stored in R2 → emailed to billing contact
6. If payment fails: Stripe retry schedule starts
   → After 3 failures: past-due → Plan & Entitlement restricts access
   → Notification Service alerts Tenant Admin
```

---

## 16. Technology Stack

### Language & Runtime

| Tool | Version | Use |
|------|---------|-----|
| TypeScript | 5 | Everywhere — server, web clients, mobile |
| Node.js | 22 LTS | Server runtime |
| React Native + Expo | Latest | Indiana mobile app |

### Backend Framework

| Tool | Use |
|------|-----|
| **NestJS** | Modular DI framework — maps to module architecture natively |
| **Fastify adapter** | HTTP transport inside Nest |
| **Socket.IO** | WebSocket gateway — sticky sessions required |

> **Why NestJS?** Its native module + dependency injection system maps directly onto clean architecture module boundaries. Modules in NestJS code become bounded domain contexts in the architecture — no mismatch to reconcile.

### Frontend Web

| Tool | Use |
|------|-----|
| Next.js 15 | All web portals: B2C, B2B, admin console |
| React 19 | UI layer |
| Tailwind CSS v4 | Styling |
| shadcn/ui | Component primitives |

### Data Stores

| Tool | Use | Notes |
|------|-----|-------|
| **PostgreSQL 16** | Primary DB | ACID, RLS, read replicas |
| **PostGIS** | Geospatial | Extension on Postgres cluster — no separate infra |
| **Drizzle ORM** | Type-safe SQL | Migrations, query builder |
| **Valkey** | Cache, sessions, leaderboards | Open-source Redis fork (Linux Foundation, 2024) |
| **Qdrant** | Vector store | Self-hosted, per-tenant namespaces |
| **Cloudflare R2** | Object storage | Zero egress fees, CDN-backed |

> **Why Valkey (not Redis)?** Redis changed its licence in 2024. Valkey is the open-source Linux Foundation fork with identical API — all Redis tooling works unchanged.

### Messaging & Events

| Tool | Use |
|------|-----|
| **BullMQ** | Job queues on Valkey |
| **Valkey Streams** | Event bus at early stage — durable, consumer groups, 7-day retention |
| **Kafka / Redpanda** | Upgrade path at scale — same adapter interface, configuration change only |

> **Why Valkey Streams (not Kafka)?** Kafka is the right answer at scale but significant operational overhead before v1. Valkey Streams give durable, consumer-group-aware pub/sub at zero additional infrastructure cost.

### AI Layer

| Tool | Use |
|------|-----|
| **Anthropic API** | Primary LLM — Claude Sonnet |
| **Vercel AI SDK** | Provider-agnostic adapter layer — streaming, tool use, provider swap |
| **MCP TypeScript SDK** | MCP server + client integration |

### Authentication

| Tool | Use |
|------|-----|
| **Auth.js v5** | Email + social OAuth flows |
| **samlify** | SAML 2.0 SSO for B2B tenants |
| **jose** | JWT signing + verification (RS256) |

### Billing & Payments

| Tool | Use |
|------|-----|
| **Stripe** | Payments, subscriptions, metered billing, invoice PDF |

### Infrastructure & Deployment

| Tool | Use |
|------|-----|
| **Docker** | Container packaging — same image dev → staging → prod |
| **Kubernetes** | Orchestration at Stage 3 — EKS / AKS / ACK |
| **Terraform** | Infrastructure as code |
| **GitHub Actions** | CI/CD pipeline |
| **Cloudflare** | CDN, WAF, DDoS protection, DNS, TLS |

### Observability

| Tool | Use |
|------|-----|
| **OpenTelemetry** | Traces + metrics — vendor-agnostic |
| **Grafana + Tempo** | Dashboards + distributed traces |
| **Loki** | Structured log aggregation |
| **Langfuse** | AI-specific tracing — prompts, token costs, agent decisions |

### Developer Tooling

| Tool | Use |
|------|-----|
| **Vitest** | Unit + integration tests |
| **Playwright** | End-to-end tests |
| **pnpm workspaces** | Monorepo package management — strict phantom dependency prevention |
| **Turborepo** | Build orchestration — incremental builds, caching |
| **Biome** | Linting + formatting — replaces ESLint + Prettier |

---

## 17. Hosting Options — Malaysia

ENVOY is headquartered in Kuala Lumpur. The PDPA 2024 amendments introduce mandatory data residency requirements that make KL-native hosting the strong preference over Singapore for Malaysian user data.

### Provider Comparison

| Provider | KL Region | PDPA Fit | Services | AI/LLM | Cost | Verdict |
|----------|-----------|----------|---------|--------|------|---------|
| **AWS** `ap-southeast-5` | ✅ Live Aug 2024 | ✅ Excellent | EKS, RDS, ElastiCache | ⚠️ Bedrock not yet in KL* | 13% cheaper than SG | **Recommended** |
| **Azure** Malaysia West | ✅ Live May 2025 | ✅ Excellent | AKS, PostgreSQL | ✅ Azure OpenAI in-region | Higher | Alt if Microsoft shop |
| **Alibaba Cloud** `ap-southeast-3` | ✅ Since 2017 | ✅ Good | ACK, ApsaraDB, Tair | ✅ Qwen via Model Studio | Cheapest | Best for SEA commerce |
| **GCP** Malaysia | 🚧 2026 target | ⚠️ SG = cross-border | GKE best-in-class | ✅ Vertex AI excellent | Competitive | Revisit in 2026 |
| **DigitalOcean** | ❌ SG only | ❌ PDPA exposure | Limited | ❌ None | Low | Not suitable |
| **Hetzner** | ❌ SG only | ❌ PDPA exposure | Bare VPS | ❌ None | Very low | Not suitable |
| **Contabo** | ❌ SG only | ❌ PDPA exposure | Bare VPS | ❌ None | Lowest | Staging only |

> *AWS ap-southeast-5 Bedrock gap: Use Anthropic API direct (~30–40ms additional RTT vs local — imperceptible for streaming) with Singapore Bedrock (`ap-southeast-1`) as circuit-breaker fallback.

### Recommendation by Scenario

| Scenario | Provider |
|----------|---------|
| AWS-familiar team | AWS `ap-southeast-5` |
| Microsoft 365 / Entra ID organisation | Azure Malaysia West |
| Heavy SEA + China commerce clients | Alibaba Cloud |
| Best Kubernetes + AI (future) | GCP — revisit when Malaysia region opens |
| Dev / test environments | Contabo Singapore (synthetic data only) |

> **Decision deferred:** The production cloud choice is intentionally deferred to end of Phase 4, when real workload data is available to make an informed decision.

---

## 18. Development Stages

ENVOY uses a four-stage infrastructure progression that decouples the build from the hosting decision entirely.

### Stage 1a — Windows Native + Docker Desktop

**Cost:** $0/month | **Start:** Immediately

- Claude Code runs natively from PowerShell (no WSL2 required)
- Docker Desktop with WSL2 backend engine enabled (Docker internal setting — no developer WSL2 setup)
- All data services via Docker Compose: PostgreSQL + PostGIS, Valkey, Qdrant
- NestJS in hot-reload mode, Vitest in watch mode

**Known friction points:**
- File watching slightly slower (NTFS translation layer)
- Turborepo incremental builds a bit slower on large codebases
- Some bash shell scripts may need PowerShell equivalents

**Upgrade trigger to 1b:** Turborepo builds feel slow, Vitest watch has noticeable latency, or a shell script fails on PowerShell.

### Stage 1b — Windows + WSL2 Ubuntu 24.04

**Cost:** $0/month | **Setup:** 20 minutes

```bash
# Install WSL2 (PowerShell Admin)
wsl --install
# This installs Ubuntu 24.04 by default
```

**Critical rule:** Project files must live **inside** the WSL2 filesystem (`~/projects/envoy/`) — not under `/mnt/c/`. This is what delivers the performance benefit.

**What improves:**
- Turborepo builds ~3× faster (native Linux filesystem)
- Vitest watch responds instantly to file changes
- All bash shell scripts work natively
- Claude Code has full Linux sandbox capability
- Experience identical to macOS

**Per-developer upgrade** — not a team-wide decision. Same Git repo, same codebase.

### Stage 2 — Contabo Singapore Staging

**Cost:** ~$35–60/month | **Trigger:** Ready for integration testing

Single Ubuntu 24.04 VPS running Docker Compose + Nginx. Production-mirror configuration without Kubernetes overhead.

**Recommended spec:** 8–16 vCPU, 30–60 GB RAM, 200 GB NVMe

**Stack:** NestJS + Next.js + PostgreSQL + Valkey + Qdrant + Nginx

**External services (same as production):** Anthropic API, Cloudflare CDN + R2, Stripe (test mode), Resend (email)

**CI/CD:** On push to `main` → GitHub Actions builds Docker images → pushes to registry → SSH deploys to VPS → health check → auto-rollback if check fails. Under 5 minutes total.

> ⚠️ **PDPA rule:** All staging data must be **synthetic or anonymised**. Real Malaysian user PII must never appear in the Contabo Singapore environment.

> **Portability guarantee:** The same Docker images running on Contabo go directly into Kubernetes in Stage 3. No rebuild, no application changes.

### Stage 3 — Production Cloud (KL)

**Cost:** Provider-dependent | **Trigger:** End of Phase 4

KL-native cloud provider (AWS / Azure / Alibaba — decision made at end of Phase 4 with real workload data).

**Kubernetes cluster:**
- API pods: 3+ replicas, HPA on CPU/RPS
- Worker pods: BullMQ consumers, autoscaled by queue depth
- WebSocket pods: Socket.IO with NGINX sticky sessions
- Qdrant: StatefulSet with persistent volumes
- 3 Availability Zones, PodDisruptionBudget

**Managed data layer:**
- PostgreSQL: RDS/Cloud SQL Multi-AZ + 2 read replicas
- Valkey: ElastiCache/Memorystore cluster mode + AOF
- R2: Cloudflare object storage, zero egress, CDN

**Network topology:**
- Public subnet: NGINX ingress, NAT gateway, bastion only
- Private subnet: all app pods — no direct internet inbound
- Data subnet: PostgreSQL, Valkey, Qdrant — no internet egress at all

**Migration from Stage 2:**
```
1. Terraform brings up cloud infrastructure
2. pg_dump → RDS restore (database migration)
3. R2 object sync
4. Cloudflare DNS cutover
5. Health check validates
```
Zero application code changes required.

---

## 19. Multi-Developer Team Workflow

### Git Branching Strategy — Trunk-Based

| Branch | Purpose |
|--------|---------|
| `main` | Production-ready at all times. Protected — no direct push. Auto-deploys to staging on merge. |
| `release/v*` | Cut from main for production deploys. Tagged and promoted. |
| `feat/identity-sso` | Short-lived feature branch. Named: `module/slice`. Merge within days, not weeks. |
| `feat/indiana-qr-scan` | Different developer, different slice — no file conflicts by design. |
| `fix/billing-webhook` | Bug fixes follow the same pattern. Small scope, fast merge. |

### Work Assignment

**By module:** Each developer owns one or two modules end-to-end.

Example: Identity + Gateway → Dev A · Indiana → Dev B · Ambassadors → Dev C · Billing + Platform → Dev D

**By slice within a module:** Two devs on the same module split by feature slice. VSA means slices are fully isolated — zero file conflicts in normal flow.

**Shared kernel rule:** Before touching `src/shared/` (event schemas, value objects, error types), notify the team. Changes ripple into every module.

### Per-Developer Local Setup

```bash
# 1. Clone
git clone https://github.com/envoy/platform.git

# 2. Install dependencies
pnpm install

# 3. Copy environment file
cp .env.example .env.local
# Fill in: ANTHROPIC_API_KEY, DB credentials, etc.

# 4. Start data services
docker compose up -d
# Starts: PostgreSQL + PostGIS, Valkey, Qdrant

# 5. Run migrations
pnpm migrate:dev

# 6. Start the app
pnpm dev
# NestJS + all Next.js portals in watch mode

# 7. Run tests (affected modules only)
pnpm test --filter=affected
```

Target: **under 30 minutes** from zero to fully running local ENVOY stack.

### PR Requirements

Every PR must pass before merge:

- [ ] TypeScript compiles — no `any` escapes in domain or application layers
- [ ] Biome lint passes — no formatting violations
- [ ] Module boundary lint passes — no cross-module internal imports (build fails)
- [ ] All affected tests pass
- [ ] At least one reviewer approval
- [ ] PR scoped to one feature slice or one bug — not a grab-bag

### Team Size Guidance

| Team Size | Approach |
|-----------|---------|
| 1–2 developers | One person per module. Self-review with checklist acceptable. |
| 3–5 developers | Module ownership per person. Pair on Ambassadors. 1 reviewer on every PR. |
| 6–10 developers | Two-person squads per product. 2 reviewers on `shared/` PRs. |
| 10+ developers | Consider extracting Ambassadors to a separate repo if squads diverge. |

---

## 20. Claude Code Setup

### The Most Important Action Before Any Code

Write the root `CLAUDE.md` and each module's `CLAUDE.md` **first** — before any implementation code. These files are committed to Git and shared by the whole team. When any developer opens Claude Code, it reads the same architecture context.

### Root `CLAUDE.md` Must Include

```markdown
# ENVOY Platform

## Architecture
Single deployable modular monolith. Clean Architecture + Vertical Slice Architecture (VSA).

## Modules
- identity/ — authentication, tenant management, RBAC
- platform/ — shared services (profiles, notifications, media, search, analytics)
- indiana/ — gamification treasure hunt product
- ambassadors/ — digital AI agent product
- billing/ — subscriptions, payments, entitlements
- gateway/ — API entry point, rate limiting, WebSocket
- shared/ — value objects, typed events, error types

## Module Boundary Rule
NEVER import from another module's internal directories.
Only import from module/index.ts (the public contract).
Violation fails the CI build.

## Dependency Direction Rule
Infrastructure depends on Domain. Domain never depends on Infrastructure.
Never import ORM classes or framework types into domain entities.

## Test Strategy
Unit tests per feature slice. Integration tests per module public boundary.

## Commands
pnpm build       — build all packages
pnpm test        — run all tests
pnpm lint        — Biome lint check
pnpm migrate:dev — apply pending Drizzle migrations

## Anti-Patterns
- No domain logic in controllers
- No direct DB access outside infrastructure layer
- No inline LLM prompt strings — all prompts in ambassadors/prompts/
- No any type escapes in domain or application layers
```

### Module `CLAUDE.md` Must Include

- Module purpose and exact domain scope
- Public API surface — what `index.ts` exports and why
- Allowed upstream dependencies
- Domain glossary (e.g. Hunt vs HuntSession vs HuntTemplate)
- Key business rules that must never be violated
- Feature slice naming conventions

### Claude Code Skills to Build First

```
.claude/skills/
├── add-feature-slice        # Scaffolds all files for a new vertical slice
├── add-domain-event         # Adds typed event to shared/events/ with boilerplate
├── add-mcp-tool             # Scaffolds MCP adapter in ambassadors infrastructure
├── run-module-tests         # Runs tests for one module with coverage report
└── check-boundaries         # Runs import boundary lint, reports violations
```

### API Key Management

| Option | Description |
|--------|-------------|
| **Option A** | Each developer uses their own Claude Max subscription. Set `ANTHROPIC_API_KEY` in `.env.local`. |
| **Option B** | Company Anthropic API account. Shared key in team password manager. Each developer copies to `.env.local`. |
| **Option C** | Company account with per-developer API keys for usage tracking per person. |

> ⚠️ Never commit API keys to Git. `.env.local` is in `.gitignore`. Only `.env.example` (with placeholder values) is committed.

### AI Development Rules

1. All ambassador prompts are versioned files in `ambassadors/prompts/` — never inline strings in code
2. Every new feature slice includes a failing test before implementation (test-first)
3. LLM adapter port interface defined in Application layer before infrastructure adapter is written
4. Any new cross-module event added to `shared/events/` with typed schema before publish/consume
5. AI-generated code must pass module boundary lint in CI before merge

---

## 21. Risks & Mitigations

| Severity | Risk | Mitigation |
|----------|------|-----------|
| 🔴 HIGH | Cross-tenant data leak | Three independent isolation layers must all fail simultaneously: application-level `tenant_id`, PostgreSQL RLS, JWT gateway validation. |
| 🔴 HIGH | Ambassador prompt injection / jailbreak | Input classification before LLM call, output filtering after, scope enforcement on tool calls, all decisions logged. Guardrail layer is in application code — independent of LLM. |
| 🔴 HIGH | LLM provider outage breaks Ambassadors | LLM is a swappable infrastructure adapter. Circuit breaker on all LLM calls. Safe canned responses on timeout. Provider-agnostic by design. |
| 🟡 MED | GPS spoofing in Indiana | Server-side coordinate validation (client sends, server checks). Teleport detection. QR scan as complementary validation requiring physical presence. |
| 🟡 MED | Module boundary drift | CI build fails on cross-module internal imports. Module `index.ts` is the only legal export surface. ADRs document boundaries. Module `CLAUDE.md` files instruct Claude Code never to cross boundaries. |
| 🟡 MED | AI token costs spiralling | Per-tenant token cost tracking via Usage Metering. Interaction quotas enforced by Plan & Entitlement. Cost-per-interaction trend in Ambassador Analytics. Circuit breaker on runaway loops. |
| 🟡 MED | PDPA non-compliance in staging | Process rule: staging data must always be synthetic or anonymised. Enforce from day one. |
| 🟢 LOW | Monolith unmaintainable at scale | Module boundaries are microservice-ready. Indiana can be extracted by changing infrastructure adapters to HTTP clients — one pipeline change, zero application changes. |

---

## 22. Build Roadmap

### Phase 0 — Week 1 — Foundation

> Write every `CLAUDE.md` file before touching application code.

Deliverables:
- Monorepo setup (pnpm workspaces + Turborepo)
- Root `CLAUDE.md` + 7× module `CLAUDE.md` files
- Shared module (value objects, typed event schemas, error types)
- CI pipeline with module boundary linting
- `docker-compose.yml` for full local stack
- ADR #001: Modular monolith decision

### Phase 1 — Weeks 2–4 — Identity + Gateway

> Nothing else can be built correctly without auth.

Deliverables:
- Email authentication (bcrypt, email verification, lockout)
- Social OAuth (Google, Apple, LinkedIn)
- SSO/SAML with JIT provisioning
- Tenant provisioning + staff invitations
- RBAC engine (5 roles)
- API Gateway + JWT validation middleware
- WebSocket gateway + sticky sessions
- Rate limiting on Valkey

### Phase 2 — Weeks 5–6 — Platform Core + Billing Foundation

Deliverables:
- User Profile Service
- Notification Service (push, email, in-app)
- Media Service (presigned uploads, QR generation)
- Message Bus setup (Valkey Streams)
- Plan & Entitlement Service
- Stripe integration + Subscription Service
- Usage Metering (event bus consumer)

### Phase 3 — Weeks 7–12 — Indiana (Full Product)

> Build slice by slice. Digital puzzle first (no physical component), then GPS, QR, photo.

Deliverables:
- Hunt Engine (lifecycle state machine)
- Digital clue type
- Session Manager (Valkey state + PostgreSQL durability)
- Gamification Engine (Valkey sorted sets + WS broadcast)
- GPS proximity validation (PostGIS)
- QR Code Service (HMAC signing + replay prevention)
- Photo Submission Service (R2 + AI moderation + review queue)
- Team Service (shared sessions + team chat)
- Indiana Mobile App (React Native + Expo)
- **Beta test: real-world GPS and QR validation**

### Phase 4 — Weeks 13–20 — Ambassadors (AI Agent Product)

> Single-turn agents before multi-turn. Guardrails before public access.

Deliverables:
- Ambassador Catalogue
- Configuration Engine with guardrail enforcement
- LLM Adapter (Vercel AI SDK → Claude Sonnet)
- Agent Runtime (basic single-turn)
- Guardrails & Safety layer
- Memory Service + RAG (Qdrant embeddings)
- MCP Integration Layer (built-in tools + tenant connections)
- Management Dashboard
- Ambassador Analytics (Langfuse integration)
- **Production hosting decision** (AWS / Azure / Alibaba)

### Phase 5 — Ongoing — Hardening

Deliverables:
- OpenTelemetry + Grafana + Loki observability stack
- Invoice Service (PDF, tax, multi-currency)
- Admin Console (hunt authoring, ambassador templates)
- Content Management System
- Search Service (faceted + geo-search)
- Analytics dashboards (tenant + platform)
- Platform-wide load testing
- DR warm standby (Singapore) when first enterprise SLA required

---

## Appendix: Key Event Schemas

Core events published to the Message Bus. All must be defined in `src/shared/events/` before being published or consumed.

| Event | Publisher | Consumers |
|-------|-----------|-----------|
| `tenant.created` | Identity | Billing (start trial) |
| `hunt.completed` | Indiana | Billing (metering), Notification, Gamification |
| `clue.completed` | Indiana | Gamification Engine |
| `ambassador.activated` | Ambassadors | Billing (metering) |
| `ambassador.interaction` | Ambassadors | Usage Metering, Analytics |
| `payment.received` | Billing | Subscription Service, Notification |
| `payment.failed` | Billing | Subscription Service, Notification |
| `submission.approved` | Indiana | Clue Service (unlock), Notification |

---

## Appendix: ADR Index

| ADR | Decision | Status |
|-----|---------|--------|
| ADR-001 | Modular monolith over microservices | Accepted |
| ADR-002 | Valkey over Redis (licence change 2024) | Accepted |
| ADR-003 | Valkey Streams as early event bus, Kafka at scale | Accepted |
| ADR-004 | PostGIS on primary cluster, no separate geospatial store | Accepted |
| ADR-005 | Shared schema multi-tenancy with RLS | Accepted |
| ADR-006 | Firebase rejected — incompatible with relational domain model | Rejected |
| ADR-007 | Contabo Singapore for staging only — PDPA constraint | Accepted |
| ADR-008 | Production cloud provider — **decision pending Phase 4** | Pending |

---

*Generated from the ENVOY Platform Architecture Reference document.*
*For questions, refer to the full interactive reference document or the architecture diagram.*
