# Identity Module — Claude Code Context

**Module path:** `src/modules/identity/`
**Public contract:** `src/modules/identity/index.ts`

---

## Module Scope

The Identity module owns **everything related to proving who a user is and what they are allowed to do**. This is the foundation all other modules depend on. Nothing in ENVOY works without this module being correct.

**This module owns:**
- User authentication (all 4 providers)
- JWT issuance and session management
- B2B tenant provisioning and configuration
- Staff invitation lifecycle
- Role-based access control (RBAC)
- SSO/SAML configuration per tenant

**This module does NOT own:**
- User profile data (→ Platform module)
- Billing entitlements (→ Billing module)
- Any product-specific logic (→ Indiana, Ambassadors modules)

---

## Allowed Dependencies

```
Identity depends on: Shared only
Nothing depends on Identity directly except: Platform, Indiana, Ambassadors, Billing, Gateway
```

---

## Feature Slices

```
features/
├── login-email/          ← Email + password auth (bcrypt, lockout, reset)
├── login-social/         ← Google, Apple, LinkedIn OAuth 2.0 PKCE
├── login-sso/            ← SAML 2.0 SSO for B2B tenants
├── register/             ← New user registration (B2C and B2B admin)
├── manage-tenant/        ← Tenant provisioning, config, staff invitations
└── rbac/                 ← Role definitions, permission checks, audit log
```

---

## Domain Glossary

| Term | Definition |
|------|-----------|
| **User** | Any authenticated person. Can be B2C consumer, B2B staff, or Platform Admin. |
| **Tenant** | A B2B company workspace. Has its own staff, config, and billing. |
| **Identity** | The combination of a User and the auth provider they used to log in. |
| **Session** | An active authenticated context. Backed by a JWT access token + refresh token pair. |
| **Role** | One of 5 fixed roles: Platform Admin, Tenant Admin, Tenant Staff, B2C Consumer, Player. |
| **SSO Config** | Per-tenant SAML IdP metadata: entity ID, login URL, X.509 certificate. |
| **JIT Provisioning** | Auto-creating a User account on first SSO login if no account exists. |

---

## JWT Structure

Every JWT issued by this module carries:

```typescript
interface JWTPayload {
  sub: string;          // user_id (UUID)
  tid: string | null;   // tenant_id (null for B2C personal accounts)
  roles: Role[];        // ['TENANT_ADMIN'] etc
  scope: string[];      // ['indiana', 'ambassadors'] — permitted products
  iat: number;
  exp: number;
}
```

**Access token TTL:** 15 minutes
**Refresh token TTL:** 7 days (rotating)

---

## Key Business Rules

1. A user can only have one active session per device. New login invalidates the previous token for that device.
2. Email + password login requires email verification before the first successful login.
3. After 5 failed password attempts: 15-minute lockout. After 10: 1-hour lockout. After 20: account locked until admin intervention.
4. SSO/SAML: tenant admins configure their IdP in the manage-tenant slice. JIT provisioning creates a User on first successful assertion. Group-to-role mapping is applied at assertion time.
5. A user may be linked to multiple auth providers (e.g. email + Google). All providers link to the same User record.
6. Tenant deletion: all staff users within the tenant are soft-deleted. Their identity records are retained for audit purposes but login is disabled.
7. RBAC: roles are embedded in the JWT and checked at the Gateway AND within individual service handlers. Both layers must agree.

---

## Auth Provider Implementations

| Provider | Library | Notes |
|----------|---------|-------|
| Email + Password | Auth.js v5 | bcrypt cost factor 12 |
| Google OAuth | Auth.js v5 | OAuth 2.0 PKCE |
| Apple Sign-In | Auth.js v5 | OAuth 2.0 PKCE |
| LinkedIn OAuth | Auth.js v5 | OAuth 2.0 PKCE |
| SAML 2.0 SSO | samlify | SP-initiated only |
| JWT | jose | RS256 signing |

---

## Public API Surface (index.ts exports)

```typescript
// Types only — no internal implementation details
export type { UserId, TenantId, Role, UserIdentity, TenantConfig }

// Commands (used by Gateway middleware)
export { ValidateTokenCommand }
export { GetUserContextQuery }
```

Do not export domain entities, infrastructure adapters, or database schemas from index.ts.

---

## Slice Naming Convention

`{verb}-{noun}` in kebab-case. Examples:
- `login-email/` ✅
- `register/` ✅
- `emailLogin/` ❌ (camelCase not allowed)
- `auth/` ❌ (too broad — each slice is one specific action)
