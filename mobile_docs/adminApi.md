# adminApi — Super Admin

Source: `src/api/adminApi.ts`. **Auth required**, role `SUPER_ADMIN` for
`/admin/*` and `/payments/stats` (the web gates the whole `/admin` area to
super admins). Note the admin universities list reuses the **public**
universities endpoint. Envelope-wrapped responses.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/admin/users` | All users |
| POST | `/admin/users` | Create user |
| PATCH | `/admin/users/{id}` | Update name/phone/role |
| PATCH | `/admin/users/{id}/status` | Activate/deactivate/suspend |
| DELETE | `/admin/users/{id}` | Delete user |
| POST | `/admin/users/{id}/resend-verification` | Resend verification email |
| GET | `/admin/audit-logs?role&search&page&limit=25` | Audit log (paginated) |
| GET | `/admin/reports/leads` · `/conversions` · `/applications` · `/sync-health` | Report blocks (see below) |
| GET | `/admin/settings` | System settings + sync defaults |
| PATCH | `/admin/settings` | Update settings |
| POST | `/admin/universities/sync` | Trigger directory sync |
| POST | `/admin/search/reindex-embeddings` | Reindex AI search embeddings |
| GET | `/public/universities?...` | Admin university list (public endpoint) |
| GET | `/public/countries` | Country names (admin variant) |
| PATCH | `/admin/universities/{id}/featured` | Toggle featured flag |
| GET | `/admin/payment-settings` | Processing fee config (Stage 1, admin view) |
| PATCH | `/admin/payment-settings` | Update processing fee config |
| GET | `/admin/application-payment-settings` | University application fee config (Stage 2) |
| PATCH | `/admin/application-payment-settings` | Update Stage-2 application fee config |
| GET | `/payments/stats?period=` | Payment & revenue statistics |
| GET | `/payments?page&limit&search&status` | All payments (paginated) |
| GET | `/payments/{id}` | Payment detail |
| GET | `/payments/{id}/receipt` | Receipt download (blob) |
| GET | `/admin/intakes` | All target study intakes |
| POST | `/admin/intakes` | Create target intake |
| PATCH | `/admin/intakes/{id}` | Update target intake |
| DELETE | `/admin/intakes/{id}` | Delete target intake |

Mutations typically invalidate `['admin','users']`, `['admin','audit-logs']`
and related caches on web — refetch affected lists/details on mobile.

## Users

- `GET /admin/users` → `User[]` (bare array, unpaginated).
- `POST /admin/users` body `{ name, email, phone, password, role }`
  (`actorId`/`actorName` args exist in the web signature but are **not sent**).
  Returns created `User`.
- `PATCH /admin/users/{id}` body `{ name, phone, role }`. Returns `User`.
- `PATCH /admin/users/{id}/status` body `{ status: 'ACTIVE' | 'INACTIVE' | 'SUSPENDED' }`.
  Returns `User`.
- `DELETE /admin/users/{id}` — response `data` opaque.
- `POST /admin/users/{id}/resend-verification` — no body; `data: { message? }`.

## GET /admin/audit-logs

Query: `role` (omit `'ALL'`), `search`, `page` (1); web fixes `limit=25`.
Response: array in `data` + top-level `meta` sibling → `{ items, meta }`.
Items normalized from partial/nested shapes: `actorId/actorName/actorRole`
also from `actor { id, name, role }` (defaults `''`/`'System'`/`'SUPER_ADMIN'`),
`action` defaults `'ACTION'`, `entityType` defaults `'Entity'`,
`metadata` defaults `{}`, `createdAt` defaults now.

## Reports (aggregate of 4 calls)

`useAdminReports` fetches in parallel and merges:

| Endpoint | Used fields |
| --- | --- |
| `GET /admin/reports/leads` | `total`, `byStatus`, `bySource` |
| `GET /admin/reports/conversions` | `totalEnquiries`, `invitationsSent`, `invitationsUsed`, `registeredStudentsLinked`, `transferredApplications` |
| `GET /admin/reports/applications` | `total`, `byStage` |
| `GET /admin/reports/sync-health` | see sync-health below |

Merged `AdminReportsData`: `{ totalEnquiries (conversions ?? leads.total),
invitationsSent, invitationsUsed, registeredStudentsLinked,
transferredApplications, byStatus, bySource, applicationsTotal,
applicationsByStage, cachedUniversities, lastSyncedAt, syncHealth, recentSources }`.

### Sync-health shape (used by reports + settings)

Raw: `{ cachedUniversities?, lastSyncedAt?, providerHealth?: { providers?,
lastSyncedAt?, totalUpserted? }, recentSources? }`; provider raw fields:
`provider, status, fetched, upserted, recordsCount, lastRunAt, lastSyncedAt,
lastSync, durationMs, rateLimited, error`.
Normalized per provider (`SyncProviderHealthItem`): `recordsCount ← upserted
?? fetched ?? recordsCount ?? 0`; `lastSync ← lastRunAt ?? lastSyncedAt ??
lastSync ?? block lastSyncedAt ?? now`.
`recentSources` keeps only entries with both `provider` and `sourceUrl`.
`totalUpserted` falls back to the sum of provider upserted/recordsCount.

## Settings

- `GET /admin/settings` (web also fetches `/admin/reports/sync-health` in
  parallel and merges; settings raw may embed `university_sync_health` as fallback).
  Normalized `LiveAdminSettings`:
  ```ts
  { invitation_token_expiry_hours: number,        // default 72
    university_sync_countries: string[],          // default [United Kingdom, United States, Canada, Germany, China, Russia]
    cachedUniversities, totalUpserted, syncHealth, recentSources,
    lastUniversitySyncAt: string | null }
  ```
- `PATCH /admin/settings` — body is wrapped: `{ settings: { invitation_token_expiry_hours, university_sync_countries } }`.
- `POST /admin/universities/sync` — body `{ countries: string[] }`; triggers
  (re)sync of the cached university directory. Refetch settings + public lists.
- `POST /admin/search/reindex-embeddings` — body
  `{ entityType?: string = 'all', forceReindex?: boolean = false }`.

## Admin universities & countries

- List reuses `GET /public/universities` with the same params as
  [publicApi.md](./publicApi.md#universities) (`limit` default 20 here);
  normalization is lighter (no city/address defaults).
- `GET /public/countries` (admin variant) → deduped, A→Z sorted `string[]`
  from string or `{country|name}` items.
- `PATCH /admin/universities/{universityId}/featured` — body `{ isFeatured: boolean }`;
  returns `University`. Web applies it optimistically with rollback — mobile
  may do the same.

### Tuition fees (per programme)

Programmes carry contextual fee records at `programme.tuitionFees[]` on the
public university detail (`GET /public/universities/{id}`), alongside the
legacy free-text `programme.tuition` synced string.

| Method | Path | Description |
| --- | --- | --- |
| POST | `/admin/programmes/{programmeId}/tuition-fees` | Add a fee record |
| PATCH | `/admin/tuition-fees/{id}` | Update a fee record |
| DELETE | `/admin/tuition-fees/{id}` | Delete a fee record |

Body (`TuitionFeeInput`):

```ts
{ academicYear: string,                    // e.g. "2026/2027"
  studentCategory: 'INTERNATIONAL' | 'DOMESTIC',
  amount: string,                          // number AS STRING, e.g. "28500.00" (major units)
  currency: string,                        // any code string, e.g. "GBP"
  feePeriod: 'ANNUAL' | 'SEMESTER' | 'FULL_PROGRAMME',
  sourceUrl?: string,                      // optional official fees page
  markVerified?: boolean }                 // sets verifiedAt when true
```

Record (`TuitionFeeRecord`): `{ id, programmeId, academicYear, studentCategory,
amount (string), currency, feePeriod, sourceUrl, verifiedAt, createdAt, updatedAt }`.
Validation notes (probed live): a numeric (non-string) `amount` is rejected
(`"amount must be a number string"`); other `studentCategory`/`feePeriod`
values are rejected — only the enums above are valid. After mutations,
refetch university detail + public/admin university lists.

## Payment settings

- `GET /admin/payment-settings` → normalized `PaymentConfig`
  (`amount` coerced number, `currency` default `'NGN'`, `description` default
  `'FESHIA Application Processing Fee'`, `publicKeyConfigured` from
  `publicKeyConfigured ?? publicKey`, `publicKey: string | null`).
  (Students read the public twin `GET /payments/config` — same shape.)
- `PATCH /admin/payment-settings` — body
  `{ enabled: boolean, amount: number, currency: string, description: string (trimmed) }`.
  Returns `PaymentConfig`; invalidate payment config everywhere.
- **Stage 2 (`/admin/application-payment-settings`)** — same `PaymentConfig`
  shape and body, but `description` defaults to
  `'FESHIA University Application Fee'`. Super-admin only (403 for application
  admins). This fee is charged when an application is marked `QUALIFIED`
  (see [applicationsApi.md](./applicationsApi.md#application-fee-stage-2));
  there is no public read twin — students only see the resulting payment record.

## Payments

### GET /payments/stats?period=

Super-admin payment & revenue statistics (Redis-cached server-side;
`cached: boolean` in the raw payload). `period` presets (anything else → `400`):
`all_time` (default when omitted), `today`, `this_week`, `last_7_days`,
`last_30_days`, `this_month`, `last_month`, `this_year`, `last_year`.
Optional (not used by web): `year`, `month`, `startDate`, `endDate`
(never combine with `period`), `groupBy`, `currency`.

Raw `data`:

```ts
{ filters: { label, from, to, groupBy, currency, timezone },
  configuredFee: { enabled, currency, amount, amountInSubunits, formatted },
  transactions: { total, byStatus: { PENDING, PAID, FAILED, WAIVED }, paidRate },
  revenue: { currency, amount, amountInSubunits, formatted, paidCount,
             averagePayment: { amount, amountInSubunits, formatted },
             outstanding: { amount, amountInSubunits, formatted, pendingCount },
             previousPeriod: { from, to, amount, paidCount } | null,
             growthPercent: number | null,          // null when previous period is 0/absent
             byCurrency: [{ currency, total, paidCount, formattedTotal }] },
  timeseries: [{ period, startsAt, revenue, paidCount, transactions }],
  generatedAt, cached }
```

Web-normalized `PaymentStats` (see [types.md](./types.md)): flattened counts
(`paidCount ← byStatus.PAID ?? SUCCESS ?? revenue.paidCount`, etc.),
`growthPercent: number | null`, `configuredFee { enabled, amount, currency }`,
and `timeseries` points `{ period, revenue, paidCount, transactions }`.
Amounts are major units (e.g. naira), **not** subunits — display with
`formatCurrency(amount, currency)`; do not use `amountInSubunits` for display.

### GET /payments

Query: `page` (1), `limit` (20), `search`, `status` (omit `'ALL'`).
`data` may be an array, `{ items }`, or `{ payments }` → normalized
`StudentPayment[]` (`normalizePaymentRecord`, see [studentApi.md](./studentApi.md#shared-normalization))
+ top-level `meta`.

### GET /payments/{id}

`data` is a raw payment or `{ payment }` → normalized `StudentPayment`
(fields include `channel`, `gatewayResponse`, `customMessage` advisor note).

### GET /payments/{id}/receipt

Authenticated blob download (PDF; HTML fallback by content-type). Filename on
web: `feshia-receipt-{reference or id}.{pdf|html}` — mirror on mobile when saving.

## Target Intakes

- `GET /admin/intakes` → `TargetIntake[]` (same `extractTargetIntakes` normalizer
  as `/public/intakes`, without filtering out inactive/expired intakes).
- `POST /admin/intakes` — body `CreateTargetIntakePayload` (`{ label, endDate,
  startDate?, isActive?, sortOrder? }`). Returns `TargetIntake`.
- `PATCH /admin/intakes/{id}` — body `UpdateTargetIntakePayload` (partial fields
  above). Returns `TargetIntake`.
- `DELETE /admin/intakes/{id}` — deletes an intake.

After any intake mutation, invalidate/refetch both admin intakes and `/public/intakes`.
