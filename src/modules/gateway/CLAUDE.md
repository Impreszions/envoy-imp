# Gateway Module — Claude Code Context

**Module path:** `src/modules/gateway/`
**Public contract:** `src/modules/gateway/index.ts`

---

## Module Scope

The Gateway module is the **single entry point for all external traffic**. It handles cross-cutting concerns so that all other modules are free of them: JWT validation, tenant context injection, rate limiting, routing, and WebSocket connection management.

**This module owns:**
- API route definitions and NestJS controller registration
- JWT validation middleware
- Tenant context injection (`X-Tenant-Id`, `X-User-Id` headers)
- Rate limiting (per-user and per-tenant, backed by Valkey)
- WebSocket gateway (Socket.IO rooms, sticky session config)
- Request/response logging

**This module does NOT own:**
- Any business logic — it is purely infrastructure
- Authentication (→ Identity — it validates tokens issued by Identity)

---

## Allowed Dependencies

```
Gateway depends on: All modules (SYNC) — it routes to all of them
No module depends on Gateway
```

---

## Key Rules

1. **Every inbound request is validated here.** No request reaches a module handler without passing JWT validation and rate limit checks.
2. **Tenant context is injected once.** The Gateway extracts `tenant_id` from the JWT and injects `X-Tenant-Id`. Downstream services read from the header. They never re-validate the JWT.
3. **Gateway contains no business logic.** If you find yourself writing an `if` statement based on business meaning in the Gateway, it belongs in a module instead.
4. **WebSocket sticky sessions are configured at the NGINX ingress level.** The Gateway code itself is stateless — session affinity is an infrastructure concern.

---

## Rate Limit Pattern

```typescript
// Per-user: 100 requests/minute
// Per-tenant: 1000 requests/minute
// Keys: ratelimit:user:{userId} and ratelimit:tenant:{tenantId}
// Algorithm: sliding window in Valkey
```
