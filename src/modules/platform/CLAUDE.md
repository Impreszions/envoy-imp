# Platform Module — Claude Code Context

**Module path:** `src/modules/platform/`
**Public contract:** `src/modules/platform/index.ts`

---

## Module Scope

The Platform module owns **shared services consumed by all other product modules**. It is the utility layer of the platform — the services that Indiana and Ambassadors both need but that belong to neither.

**This module owns:**
- User profile data (name, avatar, preferences — not identity/auth)
- Notification delivery (push via APNs/FCM, email via Resend, in-app)
- Media service (upload coordination, image processing, QR generation, CDN)
- Content management (internal CMS for ENVOY team — hunt authoring, ambassador templates)
- Search service (faceted hunt search, ambassador catalogue search, geo-search)
- Analytics service (platform-wide event aggregation and dashboards)

**This module does NOT own:**
- Authentication (→ Identity)
- Hunt gameplay logic (→ Indiana)
- Ambassador agent runtime (→ Ambassadors)
- Billing (→ Billing)

---

## Allowed Dependencies

```
Platform depends on: Shared, Identity
Indiana, Ambassadors, Billing call Platform: SYNC (for shared services)
```

---

## Feature Slices

```
features/
├── manage-profile/       ← User profile CRUD, avatar, preferences
├── send-notification/    ← Push, email, in-app notification delivery
├── handle-media/         ← Upload coordination, presigned URLs, image processing
├── manage-content/       ← Internal CMS for hunt content and ambassador templates
├── search/               ← Full-text and geospatial search across hunts and catalogue
└── track-analytics/      ← Event ingestion and aggregation
```

---

## Domain Glossary

| Term | Definition |
|------|-----------|
| **UserProfile** | Extended user data beyond identity. Name, avatar, bio, preferences. Owned by Platform, linked to Identity's UserId. |
| **Notification** | A message delivered to a user via one or more channels. Created from events, not called directly by product modules. |
| **MediaAsset** | Any binary file managed by the platform. Has a storage path, CDN URL, and processing status. |
| **ContentItem** | A piece of authored content (hunt definition, ambassador template) managed by the ENVOY team. |

---

## Key Business Rules

1. **Notifications are always consumed from the event bus.** Indiana never calls the Notification Service directly. It emits `hunt.completed`; Platform's notification service consumes it and decides what to deliver.
2. **Media uploads use presigned URLs.** Files never transit through the API server. The client calls the API to get a presigned R2 URL, then uploads directly to R2. The API is notified via a callback when the upload completes.
3. **Content authoring is restricted to Platform Admin role.** No B2B tenant admin or B2C user can create or modify hunt definitions or ambassador templates.

---

## Public API Surface (index.ts exports)

```typescript
export type { UserProfileId, MediaAssetId, ContentItemId }
export type { UserProfileSummary, MediaAssetUrl }
export { GetUserProfileQuery }
export { RequestMediaUploadCommand }
```
