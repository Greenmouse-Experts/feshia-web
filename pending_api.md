# Pending & Mismatched Backend APIs

Audited against live API (`https://feshia-api.onrender.com/api/v1`) and live OpenAPI spec (`https://feshia-api.onrender.com/api/docs-json`) on **2026-12-08**.

---

## 1. Missing Endpoints (`404 Not Found` / Not in OpenAPI)

### 1.1 Notifications System (Missing for All Roles)
The frontend has notification pages across all 5 workspaces (`/student/notifications`, `/crm/notifications`, `/applications/notifications`, `/cms/notifications`, `/admin/notifications`), but no notification routes exist on the backend:
- `GET /api/v1/notifications` → `404 Cannot GET /api/v1/notifications`
- `PATCH /api/v1/notifications/:id/read` → Missing from OpenAPI
- `PATCH /api/v1/notifications/read-all` → `404 Cannot PATCH /api/v1/notifications/read-all`
- **Current Frontend Behavior:** Falls back to `mockDb` notifications when requests fail.

### 1.2 Authenticated Self-Profile & Session Endpoints (Missing for Staff/Admin Roles)
Only `REGISTERED_STUDENT` has profile endpoints (`GET /api/v1/student/profile` and `PATCH /api/v1/student/profile`; staff tokens receive `403 Forbidden`). There are no self-service profile endpoints for `CUSTOMER_REP`, `APPLICATION_ADMIN`, `ARTICLE_ADMIN`, or `SUPER_ADMIN`:
- `GET /api/v1/auth/me` / `GET /api/v1/auth/profile` → `404`
- `PATCH /api/v1/auth/profile` → `404 Cannot PATCH /api/v1/auth/profile`
- `POST /api/v1/auth/logout` → Missing (if server-side refresh token revocation is required on sign out)
- **Current Frontend Behavior:** Admin profile pages (`/crm/profile`, `/applications/profile`, `/cms/profile`, `/admin/profile`) will receive `404` on live submission against `PATCH /auth/profile`.

### 1.3 CRM Application Admin Lookup for Handover (`403 Forbidden` / Missing Endpoint)
- `POST /api/v1/crm/leads/{id}/transfer` requires `toAppAdminId` (UUID of an active `APPLICATION_ADMIN`).
- Calling `GET /api/v1/admin/users?role=APPLICATION_ADMIN` as `CUSTOMER_REP` returns `403 Forbidden` (`"You do not have permission to perform this action"`).
- No CRM-scoped directory endpoint exists (tested `/crm/application-admins`, `/crm/app-admins`, `/crm/admins`, `/crm/users`, `/users/application-admins` — all `404`).
- **Requested Endpoint:** `GET /api/v1/crm/application-admins` (accessible to `CUSTOMER_REP` & `SUPER_ADMIN`, returning active `{ id, name, email }` records).
- **Current Frontend Behavior:** Prompts Customer Rep to enter a target Application Admin UUID manually when `/admin/users` returns `403`.

### 1.4 CMS Sections Read Endpoints (`404 Not Found`)
- `GET /api/v1/cms/sections` → `404 Cannot GET /api/v1/cms/sections`
- `GET /api/v1/cms/sections/{sectionKey}` → `404 Cannot GET /api/v1/cms/sections/hero`
- OpenAPI only implements `PATCH /api/v1/cms/sections/{sectionKey}`.
- **Current Frontend Behavior:** `/cms/sections` falls back to `mockDb` section definitions to render editors while saving writes to `PATCH /cms/sections/{sectionKey}` (`hero`, `about_us`, `contact_info`).

### 1.5 Public Single-Item Blog & Event Endpoints (`404 Not Found`)
- `GET /api/v1/public/blogs/{slug}` → `404`
- `GET /api/v1/public/events/{id}` → `404`
- OpenAPI only exposes list endpoints (`GET /api/v1/public/blogs`, `GET /api/v1/public/events`).
- **Current Frontend Behavior:** Detail pages fetch list endpoints (`limit: 100`) and match by `slug` / `id` client-side. This will miss older items once total records exceed 100.

### 1.6 Staff Appointment Management Endpoints (Missing)
- Students can list slots and book/cancel appointments (`/student/appointments/slots`, `/student/appointments`, `/student/appointments/{id}/cancel`), and `Appointment` statuses include `PENDING`, `CONFIRMED`, `RESCHEDULED`, `CANCELLED`.
- However, there are **no staff/CRM endpoints** (`GET /crm/appointments`, `PATCH /crm/appointments/{id}`) for advisors or admins to view, confirm, or reschedule booked appointments.

---

## 2. Endpoints with Validation Issues, Query Limitations, or Data Gaps

### 2.1 `GET /api/v1/admin/audit-logs` — Rejects `role` Filter (`400 Bad Request`)
- Sending `?role=SUPER_ADMIN` triggers `400 Bad Request`: `["property role should not exist"]` due to NestJS global `ValidationPipe({ forbidNonWhitelisted: true })`.
- Allowed query params per OpenAPI: `page`, `limit`, `search`, `action`, `entityType`.
- **Requested Fix:** Add optional `role` / `actorRole` filter query param to `AuditLogs` endpoint so role filtering works across all pages rather than only the current fetched page.

### 2.2 `POST /api/v1/ai/deep-search` — No Structured `country` Filter & Empty University Cache
- `AiDeepSearchDto` only allows `{ query, sessionId }`. Passing a structured `country` field triggers `400` (`forbidNonWhitelisted`).
- **Live Response Shape Note:** Live endpoint returns `{ sessionId, searchMode, answer, matches: { destinations, universities, programmes }, sources }`, which the frontend now normalizes cleanly.

### 2.3 `PATCH /api/v1/crm/leads/{id}` & `GET /api/v1/crm/leads` — Enum & Query Gaps
- `GET /api/v1/crm/leads` only accepts `page`, `limit`, `search`, `status`, `assignedRepId` — **no `source` query param** (source filtering is currently done client-side).
- `UpdateLeadDto.leadStatus` enum only accepts `NEW | CONTACTED | FOLLOW_UP | QUALIFIED | TRANSFERRED | UNQUALIFIED | CLOSED` (10 granular frontend statuses like `Contact Attempted` or `Awaiting Response` must be collapsed onto those 7 enums).

### 2.4 `POST /api/v1/cms/events` & `PATCH /api/v1/cms/events/{id}` — Missing `isVirtual` Field
- `CreateEventDto` and `UpdateEventDto` do not accept `isVirtual` (`title, description, imageUrl, eventDate, locationOrLink, isPublished` only).

### 2.5 `PATCH /api/v1/admin/users/{id}/status` — `SUSPENDED` State Not Yet Exposed in UI
- Backend `UpdateUserStatusDto` accepts `ACTIVE | INACTIVE | SUSPENDED`. Current admin UI only toggles `ACTIVE <-> INACTIVE`.

### 2.6 Empty / Unseeded Staging Data on `https://feshia-api.onrender.com/api/v1`
Observed during live probes on `2026-12-08`:
- `GET /api/v1/admin/reports/sync-health` → `{ cachedUniversities: 0, lastSyncedAt: null, recentSources: [] }` (`GET /public/universities` returns empty `[]` until Super Admin runs university sync).
- `GET /api/v1/public/cms/hero`, `/about_us`, `/contact_info` → `404` (`CMS section "<key>" not found`).
- `GET /api/v1/public/blogs`, `/public/events`, `/public/faqs` → `[]` (no content published yet).
- `GET /api/v1/public/destinations` → All destination records return `imageUrl: null` and omit `tagline` (frontend supplies curated fallback images/taglines).
