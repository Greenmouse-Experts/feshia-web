# applicationsApi — Application Admin (handovers & tracking)

Source: `src/api/applicationsApi.ts`. **Auth required**; role
`APPLICATION_ADMIN` (super admins also pass the web guard).
Envelope-wrapped responses.

| Method | Path | Description |
| --- | --- | --- |
| GET | `/applications/stages` | Ordered application stage definitions |
| GET | `/applications/stats` | Pipeline counts |
| GET | `/applications?pendingHandovers=true` | Pending handovers awaiting accept/reject |
| GET | `/applications?status&search&page&limit` | Owned applications (paginated) |
| GET | `/applications/{id}` | Application detail bundle |
| POST | `/applications/handovers/{transferId}/accept` | Accept a handover (takes ownership) |
| PATCH | `/applications/{id}/status` | Update processing status/notes/dates |
| POST | `/applications/{id}/activities` | Log application communication |

## Status mapping (18 stages)

`GET /applications/stages` returns `ApplicationStageItem[]` (`{ value, label, order }`,
sorted by `order`, falling back to the 18 defaults below if empty or on error).
API code ↔ label (send codes, display labels):

| API code | Label |
| --- | --- |
| `HANDOVER_ACCEPTED` | Handover Accepted |
| `INITIAL_CONSULTATION` | Initial Consultation |
| `DOCUMENTS_REQUESTED` | Documents Requested |
| `DOCUMENTS_RECEIVED` | Documents Received |
| `QUALIFIED` | Qualified |
| `APPLICATION_PREPARATION` | Application Preparation |
| `APPLICATION_SUBMITTED` | Application Submitted |
| `AWAITING_INSTITUTION_DECISION` | Awaiting Institution Decision |
| `OFFER_RECEIVED` | Offer Received |
| `TUITION_DEPOSIT_PAID` | Tuition Deposit Paid |
| `ADDITIONAL_REQUIREMENTS_PENDING` | Additional Requirements Pending |
| `VISA_SUBMITTED` | Visa Submitted |
| `VISA_GRANTED` | Visa Granted |
| `VISA_REJECTION` | Visa Rejection |
| `PREDEPARTURE_BRIEFING` | Predeparture Briefing |
| `ADMISSION_COMPLETED` | Admission Completed |
| `RE_APPLICATION` | Re-application |
| `CLOSED` | Closed |

Legacy aliases retained for existing records: `VISA_GUIDANCE` ↔ `Visa Guidance`,
`NOT_PROCEEDING` ↔ `Not Proceeding`. Unknown codes pass through unchanged in
both directions if already in the target vocabulary.

## GET /applications/stats

`data` may contain `pendingHandovers`, `acceptedHandovers`, `activeProcessing`,
`completed`, `totalApplications`, and/or `byStatus` (code- or label-keyed).
Normalized return:

```ts
{ pendingHandovers, acceptedHandovers, activeProcessing, completed }
```

Fallbacks: `completed ← byStatus.ADMISSION_COMPLETED | byStatus['Admission Completed']`;
`closed = CLOSED + NOT_PROCEEDING` (either key style);
`acceptedHandovers` defaults to `totalApplications ?? acceptedHandovers ?? 0`;
`activeProcessing ← max(0, total − completed − closed)` when absent.

## GET /applications (list + pending handovers)

The web list screen makes **two calls**:

1. `GET /applications?pendingHandovers=true` → pending transfers.
   Items may be `{ transfer, enquiry }` or flat transfer objects with an
   embedded `enquiry`. Normalized to `{ transfer, enquiry }[]`
   (items without an enquiry are dropped). Transfer names fill from nested
   `fromRep`/`toAppAdmin` (defaults `'Customer Rep'` / `'Application Admin'`);
   enquiry `universityName ← universityName ?? university.name`.
2. `GET /applications` with `status` (label→code mapped, omitted for `'ALL'`),
   `search`, `page` (1), `limit` (20). Items may be `{ application, enquiry }`
   or flat records with embedded `enquiry` (items without enquiry dropped).
   Normalized to `{ application, enquiry }[]` + pagination `meta` from the
   (second) response's top-level sibling.

`ApplicationRecord` normalization: `ownerAdminName ← ownerAdminName ??
ownerAdmin.name ?? 'Assigned Officer'`; `processingStatus` code→label;
`importantDates` accept array **or** `{ label: date }` object → always
`{ label, date }[]`; `internalNotes` defaults `''`.
**`internalNotes` is staff-only** — never surface it on student views (the
student equivalent is `studentVisibleNote`, see [studentApi.md](./studentApi.md)).

## GET /applications/{id}

`data` may be `{ application, enquiry, transfer?, transfers?, activities? }`
or a bare application record with nested `enquiry`/`transfer(s)`/`activities`.
Returns `{ application, enquiry, transfer, activities }`:

- Throws client-side if the application or its enquiry is missing.
- `transfer`: explicit `transfer` → `application.transfer` → the `ACCEPTED`
  transfer in `transfers` → first transfer → `null` (names normalized as above).
- `activities`: `adminName ← adminName ?? admin.name ?? ('FESHIA Advisor' if adminId else null)`;
  includes internal activities (staff-only).

## POST /applications/handovers/{transferId}/accept

No body (web accepts `adminId`/`adminName` args but **does not send** them;
server derives the accepting admin from the token). Accepting transfers
ownership to the caller and locks the Customer Rep out of editing.
Invalidate applications + `['crm']` + `['student']` caches afterwards.
Response `data` is opaque in the web client.

## PATCH /applications/{id}/status

Body:

```ts
{ processingStatus: <API code>,              // label converted; unknown passes through
  internalNotes?: string,                    // omitted when empty
  studentVisibleNote?: string,               // trimmed, omitted when empty — shown to the student
  importantDates?: Record<string, string> }  // label → date map, as-is
```

`adminId`/`adminName` args are **not sent**. Returns the normalized
`ApplicationRecord`. Refetch applications + student views.

## Application fee (Stage 2)

Records carry the university application fee state (list items expose these as
**siblings** of `application`; detail and status-update responses expose them
at the same level or on the record — lift them in normalization):

```ts
applicationPaymentStatus: 'NOT_REQUESTED' | 'PENDING' | 'PAID' | 'FAILED' | 'WAIVED'
isApplicationFeePaid: boolean
applicationPayment: StudentPayment | null   // paymentType: 'APPLICATION_FEE'
```

- Setting `processingStatus` to **`QUALIFIED`** automatically creates the
  `PENDING` `APPLICATION_FEE` payment for the student, emails them, and sends
  a notification; the status response returns the three fee fields above.
- `POST /applications/{id}/request-payment` — dedicated re-request endpoint
  (use after the application is `QUALIFIED`, e.g. when no invoice exists yet).
  In the web UI, the Request Payment button is disabled unless
  `application.processingStatus === 'Qualified'` (and no mutation is pending).
  Body: `{ customMessage?: string }` (optional; unknown fields are rejected).
  Returns the record with the three fee fields; refetch applications + student views.
  If the Stage-2 config is disabled (`enabled: false` / amount `0`), no
  invoice is created and the status stays `NOT_REQUESTED` even at `QUALIFIED`
  — enable it in Super Admin Settings first.
- Advancing to `APPLICATION_PREPARATION` or `APPLICATION_SUBMITTED` is
  **blocked server-side until `isApplicationFeePaid === true`** — surface the
  server's error message and the pending fee status in the UI instead of
  retrying blindly.
- The fee amount/currency/description come from the Super Admin Stage-2
  config (`/admin/application-payment-settings`, see [adminApi.md](./adminApi.md#payment-settings)).

## POST /applications/{id}/activities

Body: `{ type: ActivityType, notes: string, isInternal: boolean, attachments?: ActivityAttachment[] }`
(`attachments` omitted when empty — upload files first, see [uploadsApi.md](./uploadsApi.md);
`adminId`/`adminName`/`enquiryId` args are **not sent**). The web communication
composer defaults `type` to `'NOTE'` (no type selector).
Returns the created `LeadActivity` (unwrapped). Refetch the application detail.
Use `isInternal: false` for student-visible communications.
