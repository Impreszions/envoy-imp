# Ambassadors Module — Claude Code Context

**Module path:** `src/modules/ambassadors/`
**Public contract:** `src/modules/ambassadors/index.ts`

---

## Module Scope

The Ambassadors module owns the **Digital Ambassadors AI agent product**. This is the most architecturally novel module — it contains a full AI agent runtime built on clean architecture principles.

**The key discipline for this module:**
> LLM calls, vector store queries, and MCP tool execution are **infrastructure adapters**.
> The domain model — what an ambassador is, what it is permitted to do — is pure TypeScript with zero AI dependency.

**This module owns:**
- Ambassador catalogue and discovery
- Configuration engine (template-based customisation within guardrails)
- Agent runtime (agentic loop: perceive → reason → tool call → respond)
- MCP integration layer (built-in tools + tenant-registered tools)
- Memory service (short-term Valkey + long-term Qdrant RAG)
- Guardrails pipeline (input filter → scope enforcement → output filter)
- Management dashboard data
- Ambassador-specific analytics and cost tracking

**This module does NOT own:**
- General platform analytics (→ Platform module)
- User authentication (→ Identity module)
- Billing entitlements (→ Billing module)
- Media/file handling (→ Platform: Media Service)

---

## Allowed Dependencies

```
Ambassadors depends on: Shared, Identity, Platform
Ambassadors communicates with Billing: ASYNC only (event bus)
```

---

## Feature Slices

```
features/
├── browse-catalogue/         ← List and filter available ambassador types
├── activate-ambassador/      ← Billing check, deployment record, namespace provisioning
├── configure-ambassador/     ← Template-based config, MCP connections, KB upload
├── send-message/             ← Core agent interaction slice (the agentic loop lives here)
├── manage-memory/            ← KB document management, embedding, namespace ops
└── view-analytics/           ← Per-tenant usage, cost, performance metrics
```

---

## Infrastructure Subdirectories

```
infrastructure/
├── llm/                      ← LLM adapter (implements LLMPort)
│   ├── anthropic.adapter.ts  ← Claude Sonnet via Vercel AI SDK
│   └── llm.port.ts           ← The port interface (in application layer, not here)
├── vector/                   ← Vector store adapter (implements VectorStorePort)
│   ├── qdrant.adapter.ts     ← Qdrant client
│   └── vector-store.port.ts  ← Port interface
└── mcp/                      ← MCP tool adapters
    ├── built-in/             ← ENVOY-hosted MCP servers
    └── tenant/               ← Tenant-registered external MCP connections
```

---

## Prompts Directory

```
prompts/
├── hr-helpdesk/
│   ├── system-v1.0.md        ← Versioned system prompt
│   └── system-v1.1.md        ← Updated version
├── it-helpdesk/
│   └── system-v1.0.md
└── onboarding/
    └── system-v1.0.md
```

**Rules for prompts:**
- All prompts are `.md` files in this directory — never inline strings in TypeScript
- Versions are in the filename: `system-v{major}.{minor}.md`
- The Configuration Engine stores which prompt version a deployment uses
- Changing a prompt requires bumping the version number — never edit in place

---

## Domain Glossary

| Term | Definition |
|------|-----------|
| **AmbassadorType** | A template defined by the ENVOY team. Specifies base persona, capabilities, allowed customisations, and tool access. |
| **AmbassadorDeployment** | A specific activated instance of an AmbassadorType for a tenant. Has its own config, memory namespace, and state. |
| **Configuration** | A tenant's customisation of an AmbassadorDeployment within the bounds set by the AmbassadorType template. |
| **Guardrails** | The input/output safety pipeline applied to every agent interaction. Defined per AmbassadorType. |
| **MCPToolRegistry** | The list of tools available to a specific AmbassadorDeployment. Scoped by type + tenant config. |
| **MemoryNamespace** | A Qdrant collection dedicated to one AmbassadorDeployment's knowledge base. Named: `tenant_{tenantId}_amb_{deploymentId}`. |
| **Interaction** | A single user message → agent response turn. The atomic unit for analytics and billing. |
| **KnowledgeBase** | Tenant-uploaded documents (PDFs, text files) embedded as vectors in the deployment's MemoryNamespace. |

---

## Agent Runtime Loop — The send-message Slice

This is the core of the product. The sequence for every user message:

```
1. Receive message (WebSocket Gateway → send-message controller)
2. Guardrails.checkInput(message, deployment.config)
   → if fail: return safe rejection, log to analytics
3. MemoryService.retrieveContext(deploymentId, userId)
   → shortTerm: Valkey conversation history
   → longTerm: Qdrant ANN search (top-k KB chunks)
4. AgentRuntime.assembleContext({
     systemPrompt: prompts/{type}/system-v{version}.md,
     kbChunks: [...retrieved chunks],
     conversationHistory: [...recent turns],
     userMessage: message,
     tools: deployment.toolRegistry
   })
5. LLMAdapter.streamCompletion(context)
   → stream tokens via WebSocket to client
   → if tool_call in response: MCPLayer.executeTool(toolCall)
     → inject result → continue streaming
6. Guardrails.checkOutput(response, deployment.config)
   → if fail: replace with safe fallback, log incident
7. MemoryService.storeTurn(deploymentId, userId, { message, response })
8. AmbassadorAnalytics.recordInteraction({
     deploymentId, tenantId, tokenCount, toolsUsed, latencyMs, cost
   })
```

---

## Key Business Rules

1. **LLM calls never happen in domain or application layer code.** The `AgentRuntime` application service calls the `LLMPort` interface. The `AnthropicAdapter` infrastructure class implements it. The domain never touches the Anthropic SDK.
2. **Guardrails run before and after every LLM call.** There is no path from user message to LLM that bypasses input guardrails. There is no path from LLM response to user that bypasses output guardrails.
3. **Agents may only call tools in their MCPToolRegistry.** The registry is assembled from the AmbassadorType's allowed tools intersected with the tenant's configured connections. An agent cannot call a tool not in its registry.
4. **Prompts are immutable once versioned.** Editing `system-v1.0.md` is forbidden. Create `system-v1.1.md` instead. Deployments continue using their configured version until explicitly migrated.
5. **Each AmbassadorDeployment has its own Qdrant namespace.** There is no shared vector collection across deployments or tenants. Provisioned on activation, deleted on deactivation (GDPR).
6. **Token cost is tracked per interaction per tenant.** The analytics record includes the exact token count returned by the Anthropic API. This feeds Usage Metering for billing.
7. **A circuit breaker wraps every LLM call.** If the LLM provider is unavailable or times out: return the configured safe canned response, log the failure to analytics, do not retry in the same request.
8. **Ambassador configuration is validated against the AmbassadorType template guardrails.** A tenant cannot configure an ambassador to do something the template does not permit, regardless of what they submit.

---

## MCP Integration Rules

```typescript
// Built-in tools (ENVOY-hosted MCP servers):
// - web-search
// - document-reader
// - calendar-read
// - email-send

// Tenant-registered tools (external MCP servers):
// Added by tenant admin in configure-ambassador slice
// OAuth refresh tokens stored in Secret Management (never in DB)
// Tools available only to the deployment they were registered for
```

---

## Public API Surface (index.ts exports)

```typescript
export type { AmbassadorDeploymentId, AmbassadorTypeId }
export type { AmbassadorSummary, DeploymentStatus, InteractionRecord }
```

---

## Performance Notes

- Qdrant ANN search should return in < 50ms (p95). If exceeding, check index configuration.
- LLM streaming latency to first token: ~500–800ms expected for Claude Sonnet.
- Total interaction round trip target: < 2s to first token delivered to client.
- Context window budget: system prompt (~2k tokens) + KB chunks (~3k) + history (~4k) + message (~1k) = ~10k tokens. Stay well within Sonnet's 200k limit.
