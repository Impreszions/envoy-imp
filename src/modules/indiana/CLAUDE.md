# Indiana Module — Claude Code Context

**Module path:** `src/modules/indiana/`
**Public contract:** `src/modules/indiana/index.ts`

---

## Module Scope

The Indiana module owns the **gamification treasure hunt product**. This is the most physically interactive module — it deals with GPS coordinates, QR code validation, photo submissions, and real-time gameplay events.

**This module owns:**
- Hunt definition, lifecycle, and content delivery
- All challenge types (GPS, QR, photo, puzzle)
- Session management per player/team
- Gamification (points, badges, leaderboards)
- Team play and team chat
- Photo submission review workflow

**This module does NOT own:**
- Hunt content authoring (→ Platform: Content Management)
- Media upload infrastructure (→ Platform: Media Service)
- Push notifications (→ Platform: Notification Service)
- Billing entitlement checks (→ Billing module)
- User identity (→ Identity module)

---

## Allowed Dependencies

```
Indiana depends on: Shared, Identity, Platform
Indiana communicates with Billing: ASYNC only (event bus)
```

---

## Feature Slices

```
features/
├── create-hunt/          ← Admin only (via Platform CMS). Hunt definition + publishing.
├── join-hunt/            ← Player joins a published hunt. Creates session.
├── complete-clue/        ← Core clue completion handler. Coordinates all challenge types.
├── scan-qr/              ← QR code scanning and validation.
├── submit-photo/         ← Photo submission, AI moderation, review queue. ← AI SLICE
├── view-leaderboard/     ← Real-time leaderboard query (Valkey sorted set).
├── manage-team/          ← Team creation, invites, shared session management.
└── complete-hunt/        ← Final clue triggers hunt completion, rewards, events.
```

---

## Domain Glossary

| Term | Definition |
|------|-----------|
| **Hunt** | A defined treasure hunt experience. Has clues, rules, timing, and rewards. Created by ENVOY team only. |
| **HuntSession** | An active instance of a Hunt being played by a Player or Team. Has its own state and progress. |
| **Clue** | A single challenge within a Hunt. Has a type, content, answer, and optional hint. |
| **Challenge** | The specific task within a Clue. Four types: GPS proximity, QR scan, photo submission, digital puzzle. |
| **ClueAnswer** | The player's submitted response to a challenge. Has a validation result. |
| **Submission** | A player's photo/media uploaded as proof of task completion. Has a moderation status. |
| **Player** | A user currently participating in a HuntSession. Role-scoped to the active session. |
| **Team** | A group of Players sharing a single HuntSession. Any member can complete challenges for the team. |
| **Leaderboard** | Ranked list of players/teams within a HuntSession by points. Stored as Valkey sorted set. |

---

## Hunt Lifecycle

```
Draft → Published → Active → Completed → Archived
```

- **Draft:** Only visible to ENVOY team in Admin Console
- **Published:** Visible to eligible users based on entitlement
- **Active:** At least one HuntSession is in progress
- **Completed:** All sessions closed, rewards issued
- **Archived:** No new sessions; history preserved

---

## Challenge Types

| Type | Validation mechanism | Physical presence required? |
|------|---------------------|----------------------------|
| **GPS proximity** | Server-side PostGIS ST_DWithin query | Yes (GPS coordinates) |
| **QR scan** | HMAC-SHA256 token signature + replay check (Valkey) | Yes (must scan physical code) |
| **Photo submission** | AI moderation → optional manual review | Yes (photo at location) |
| **Digital puzzle** | Text/image answer match (exact or tolerant) | No |

---

## Key Business Rules

1. **A clue cannot be completed unless the previous clue in the sequence is already complete.** This is enforced by the Clue Service, not the controller.
2. **GPS validation is always server-side.** The mobile client sends coordinates; the server decides if the player is close enough. Clients never self-validate proximity.
3. **QR tokens must be replay-protected.** Once a QR code is successfully scanned for a session, the token is recorded in Valkey. Duplicate submission within the session TTL returns an error.
4. **Photo submissions go through moderation before clue is marked complete.** The submission is in PENDING state until AI moderation passes (auto-approve) or ENVOY team manually reviews.
5. **In team play, any team member completing a challenge advances progress for the entire team.** The first successful completion wins; subsequent attempts by other members are no-ops.
6. **Gamification points are applied atomically.** Points, bonuses, and penalties are calculated and applied in a single Valkey transaction to prevent race conditions.
7. **A hunt can have a time limit.** If the session time limit expires, the session is automatically closed and scored based on clues completed.
8. **Hunt content is authored only by the ENVOY team.** No client-facing UI allows creating or modifying hunt definitions. Content flows from Admin Console → Content Management → Indiana: create-hunt slice.

---

## Real-Time Events (WebSocket)

All real-time events broadcast via WebSocket Gateway using Socket.IO rooms keyed by `session_id`:

| Event | Trigger | Payload |
|-------|---------|---------|
| `leaderboard.updated` | Any point change | `{ rankings: LeaderboardEntry[] }` |
| `clue.unlocked` | Clue completed → next clue available | `{ clueId, clueIndex }` |
| `hunt.completed` | Final clue completed | `{ sessionId, finalScore, rewards }` |
| `team.message` | Team chat message | `{ userId, message, timestamp }` |

---

## Infrastructure Notes

- **Leaderboard:** Valkey `ZADD` on every point award. `ZRANGE` for read. Room-based WS broadcast.
- **Session state:** Written to Valkey on every update. Flushed to PostgreSQL every 30s and on close.
- **QR replay prevention:** Valkey key `qr:{sessionId}:{tokenId}` with TTL = session duration.
- **Photo storage:** R2 via presigned URL. Path: `/{tenantId}/submissions/{sessionId}/{submissionId}`.
- **GPS proximity:** PostGIS `ST_DWithin(clue_location, player_point, radius_metres)`.

---

## Public API Surface (index.ts exports)

```typescript
export type { HuntId, SessionId, ClueId, TeamId }
export type { HuntSummary, SessionState, LeaderboardEntry }
```

Do not export domain entities, Valkey keys, or database schemas.

---

## Slice Naming Convention

Same as root convention: `{verb}-{noun}` in kebab-case.

The `submit-photo/` slice is the **AI slice** — it coordinates with the Platform Media Service and an AI moderation adapter. It is the only Indiana slice that touches the AI infrastructure layer.
