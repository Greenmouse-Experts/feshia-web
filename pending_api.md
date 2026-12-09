# Pending & Mismatched Backend APIs

Audited against live API (`https://feshia-api.onrender.com/api/v1`), live OpenAPI spec (`https://feshia-api.onrender.com/api/docs-json`), and `FESHIA API.postman_collection.json` on **2026-12-09**.

---

## 1. Endpoints with Validation Mismatches or Remaining Contract Gaps

### 1.1 `PATCH /api/v1/crm/leads/{id}` — `leadStatus` Enum Narrower Than Frontend Statuses
- `UpdateLeadDto.leadStatus` only accepts 7 enum values: `NEW | CONTACTED | FOLLOW_UP | QUALIFIED | TRANSFERRED | UNQUALIFIED | CLOSED`.
- The frontend (`src/api/crmApi.ts`, `src/api/types.ts`) exposes 10 granular statuses and must collapse `'Contact Attempted'` onto `CONTACTED` and `'Awaiting Response'` / `'Interested'` onto `FOLLOW_UP`.

---

## 2. Remaining Staging Data & Sync Gaps on `https://feshia-api.onrender.com/api/v1`

Observed during live probes on **2026-12-09**:

- **`GET /api/v1/public/destinations` & `GET /api/v1/public/destinations/{slug}`:** All 6 destination records now include `imageUrl`, but still omit `tagline` (frontend `src/api/publicApi.ts` falls back to local/generated taglines).
- **`GET /api/v1/admin/reports/sync-health` & `GET /api/v1/public/universities/{id}`:** `HIPO` synced `10,256` universities (`lastSyncedAt: 2026-12-09T09:03:45.666Z`), but `DEQAR` failed (`status: "FAILED"`, `error: "fetch failed"`) and `UNIVS` / `EDLINK` were `SKIPPED`. Cached university records still have `logoUrl: null`, `overview: null` (detail endpoint returns placeholder fallback text), and `programmes: []` (0 programmes in `GET /public/universities/{id}` and `POST /ai/deep-search`).
- **Unseeded Transactional Staging Data (`total: 0`):** `GET /api/v1/crm/leads`, `GET /api/v1/crm/appointments`, `GET /api/v1/applications`, and `GET /api/v1/notifications` all return `200 OK` with empty `data: []` (`total: 0`).
