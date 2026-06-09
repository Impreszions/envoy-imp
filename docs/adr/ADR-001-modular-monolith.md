# ADR-001: Modular Monolith over Microservices

**Date:** June 2026
**Status:** Accepted
**Deciders:** Adrian (Founder), Architecture team

---

## Context

ENVOY is a multi-product, multi-tenant, AI-native platform. We needed to decide between a microservices architecture (separate deployable services per domain) and a modular monolith (single deployable with enforced internal boundaries).

## Decision

**We will use a single deployable modular monolith.**

Seven modules (Shared, Identity, Platform, Indiana, Ambassadors, Billing, Gateway) with boundaries enforced by import linting in CI. Modules communicate synchronously via direct function calls (within allowed dependency direction) or asynchronously via the event bus.

## Rationale

1. **AI-assisted development:** Claude Code and similar agents work within bounded context windows. A monolith with clear module boundaries gives agents a complete, coherent picture of any feature. Microservices fragment context across repositories.

2. **Operational simplicity at early scale:** One deploy pipeline, no distributed tracing overhead, no network latency between services, no cross-service transaction complexity.

3. **Extraction is built in:** Module boundaries are enforced at the code level (not network level). Any module can be extracted into a standalone service by swapping its infrastructure adapters to HTTP clients — one pipeline change, zero application code changes.

4. **Industry validation:** As of 2026, 42% of organisations are actively consolidating microservices back into modular monoliths, with AI agent compatibility cited as a primary driver.

## Consequences

- Module boundary violations fail the CI build. There are no exceptions.
- Adding a cross-module dependency requires updating the dependency map and discussing with the team.
- The monolith must be the production unit. Each module is not independently deployable until explicitly extracted.

## Extraction triggers

A module should be extracted into a standalone service only when:
1. It has a **measured, proven** scaling bottleneck (not anticipated)
2. It needs independent deployment cadence for business reasons
3. Its team has grown large enough to justify repository overhead

Do not extract speculatively.
