# ENVOY Platform — Lead Architect Handoff

**For:** Lead Developer / Architect
**From:** Adrian (Founder)
**Date:** June 2026

---

## What this package contains

You are receiving the complete Claude Code context for the ENVOY platform. This was designed through an extended architecture session and represents all major decisions made to date. Your role is to oversee the full build from here.

### Files in this package

```
CLAUDE.md                              ← Start here. Primary Claude Code context.
docs/
├── ENVOY-ARCHITECTURE.md              ← Full architecture reference (1,100+ lines)
├── architecture-diagram.html          ← Interactive system diagram (open in browser)
├── platform-reference.html            ← Full HTML reference document
└── adr/
    ├── ADR-001-modular-monolith.md    ← Why modular monolith
    └── ADR-002-to-008.md              ← All other major decisions
src/
├── shared/
│   └── CLAUDE.md                      ← Shared kernel context
└── modules/
    ├── identity/CLAUDE.md             ← Identity & auth module context
    ├── indiana/CLAUDE.md              ← Indiana product module context
    ├── ambassadors/CLAUDE.md          ← Ambassadors AI module context
    ├── billing/CLAUDE.md              ← Billing module context
    ├── platform/CLAUDE.md             ← Platform core module context
    └── gateway/CLAUDE.md             ← Gateway module context
.claude/
└── skills/
    ├── add-feature-slice.md           ← Scaffold a new vertical slice
    ├── add-domain-event.md            ← Add a typed event to shared/events/
    ├── add-mcp-tool.md                ← Add an MCP tool adapter
    └── check-boundaries.md           ← Validate module import boundaries
```

---

## How to set up your Claude Code environment

### Step 1 — Place these files in your project root

These files should be committed to the ENVOY repository as part of Phase 0 (Week 1). The directory structure mirrors the actual codebase structure.

```bash
# In your project root:
cp CLAUDE.md ./CLAUDE.md
cp -r docs/ ./docs/
cp -r src/ ./src/       # merge with existing src/ if it exists
cp -r .claude/ ./.claude/
```

### Step 2 — Set up your local stack

```bash
# Install dependencies
pnpm install

# Start data services
docker compose up -d

# Apply migrations
pnpm migrate:dev

# Start dev server
pnpm dev
```

### Step 3 — Open Claude Code

Claude Code reads `CLAUDE.md` automatically on session start. It also reads the module-specific `CLAUDE.md` when you navigate to a module directory or ask about a specific module.

```bash
# From the project root:
claude
```

---

## Where the design currently stands

### Decisions locked — do not revisit without an ADR

| Decision | Reference |
|----------|-----------|
| Modular monolith (not microservices) | ADR-001 |
| TypeScript everywhere | Root CLAUDE.md |
| NestJS + Fastify adapter | Root CLAUDE.md |
| PostgreSQL 16 + PostGIS (no separate geospatial store) | ADR-004 |
| Valkey (not Redis) | ADR-002 |
| Valkey Streams as early event bus | ADR-003 |
| Qdrant for vector store | Root CLAUDE.md |
| Cloudflare R2 for object storage | Root CLAUDE.md |
| Vercel AI SDK as LLM adapter layer | Root CLAUDE.md |
| Shared schema multi-tenancy + RLS | ADR-005 |
| Firebase rejected | ADR-006 |
| Contabo Singapore for staging only | ADR-007 |
| pnpm workspaces + Turborepo | Root CLAUDE.md |
| Biome for lint/format | Root CLAUDE.md |

### Decisions still open — your responsibility to drive

| Decision | Priority | Notes |
|----------|---------|-------|
| **Data model design** | 🔴 Phase 0 — urgent | All modules. PostgreSQL schema + Drizzle. Start with Identity + Shared. |
| **Production cloud provider** | 🟡 End of Phase 4 | AWS vs Azure vs Alibaba. See ADR-008. |
| **OpenAPI spec design** | 🟡 Phase 1 | API contracts before implementation. |
| **Mobile Expo SDK version** | 🟢 Phase 3 | React Native confirmed; SDK version to confirm. |

---

## Immediate next steps (Phase 0 — Week 1)

Your first week deliverables:

1. **Set up the monorepo** — pnpm workspaces, Turborepo config, Biome config
2. **Commit all CLAUDE.md files** — these files before any application code
3. **Build the Shared module** — `TenantId`, `UserId`, `Money` value objects; all event schemas from the table in the architecture doc; error hierarchy
4. **Set up CI** — GitHub Actions pipeline with: TypeScript check, Biome lint, boundary lint, Vitest, boundary check as required gates
5. **Create `docker-compose.yml`** — PostgreSQL 16 + PostGIS extension, Valkey, Qdrant. All with health checks.
6. **Write ADR-001** — Document the modular monolith decision formally in your own words for the team
7. **Design the data model** — This is the most important architectural decision not yet made. Start here after the monorepo is running.

---

## How to continue the architecture conversation

The full design history is in `docs/ENVOY-ARCHITECTURE.md`. All rationale is documented there and in the ADRs.

To continue architecture discussions with Claude Code, start sessions with:

> "I am the lead architect on the ENVOY platform. The full architecture has been designed and is documented in CLAUDE.md, the module CLAUDE.md files, and docs/ENVOY-ARCHITECTURE.md. I need to continue with [specific topic — e.g. data model design for the Identity module]."

Claude Code will read the CLAUDE.md files and have full context of every decision made to date.

---

## Team structure when developers join

Recommended module ownership for a 4-developer team:

| Developer | Modules | Notes |
|-----------|---------|-------|
| **You (Lead)** | Architecture oversight, Shared, Gateway | Review all PRs. Own boundary decisions. |
| **Dev 1** | Identity + Billing | Foundation — needed before products |
| **Dev 2** | Indiana | Product engineer — mobile experience |
| **Dev 3** | Ambassadors | AI engineer — agent runtime, MCP, RAG |

Platform module: shared responsibility, lead coordinates.

---

## Questions to resolve in your first week

1. **Who hosts the Git repository?** (GitHub Organisation recommended)
2. **What is the Anthropic API key management approach?** (Options in Root CLAUDE.md section 20)
3. **Are there any existing company standards** for commit message format, PR template, or code review process that should be added to the CLAUDE.md files?
4. **What is the target beta launch date for Indiana?** This determines Phase 3 urgency.
5. **Are there any B2B pilot tenants already identified?** Their specific requirements (e.g. which IdP for SSO, which tools for ambassador MCP) should inform Phase 1 and Phase 4 design.

---

Good luck. The architecture is designed to set the team up for success. The CLAUDE.md files are your most powerful tool — keep them alive as the codebase grows.
