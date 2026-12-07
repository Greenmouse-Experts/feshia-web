# FESHIA – Study Abroad & University Admission Platform (Master Context)

## 1. Project Overview & Repositories
* **Product:** FESHIA (Client: Edufacts Consulting | Prepared by: Greenmouse Technologies)
* **Platforms:** Responsive Web App, Cross-Platform Mobile App, Role-Based Admin & Sub-Admin Dashboards.
* **Tech Stack:**
  * **Backend (`Greenmouse-Experts/feshia-API`):** Node.js, NestJS, PostgreSQL (Prisma/TypeORM), JWT + RBAC, `@nestjs/schedule`.
  * **Web Frontend (`Greenmouse-Experts/feshia-web`):** TanStack Start (`@tanstack/react-router` / `@tanstack/react-start`), TanStack Query, Zustand & Jotai, React Hook Form + Zod, shadcn/ui, Tailwind CSS, `tsgo --noEmit` (strictly `tsgo`, never `tsc`).
  * **Mobile App:** React Native / Expo sharing the exact NestJS REST API contracts.

---

## 2. User Roles & RBAC Matrix
1. **Guest Visitor:** Browse public website, search cached university directory, explore study destinations (UK incl. London, USA, Canada, Germany, China, Russia + expandable), use AI Deep Search & AI Chatbot, read blogs/events/FAQs, submit enquiries without registering.
2. **Prospective Student:** Submits unauthenticated enquiry (gets unique `reference_number`), receives Customer Rep email with single-use hashed registration link, registers and auto-links account to existing enquiry.
3. **Registered Student (`REGISTERED_STUDENT`):** View/follow up on linked enquiries (external-facing statuses/updates only—never internal admin notes), manage profile, book consultation appointments, write & submit student blogs (`PENDING_REVIEW`).
4. **Customer Representative Admin (`CUSTOMER_REP`):** Manage incoming leads, log calls/emails/meetings/notes, send branded email responses with auto-injected unique registration links, track registration status (`Not Invited`, `Invitation Sent`, `Registered`, `Invitation Expired`), qualify leads, and transfer `QUALIFIED` leads to Application Admins.
5. **Application Admin / Officer (`APPLICATION_ADMIN`):** View pending handovers, review history, accept ownership, manage off-platform university application progress across 13 internal statuses, log ongoing admission communications.
6. **Article Admin (`ARTICLE_ADMIN`):** Manage official educational blogs, moderate student blog submissions (approve/reject with reason), manage Events (`Upcoming`/`Past`), manage FAQs (categories + ordering), and update CMS website sections.
7. **Super Admin (`SUPER_ADMIN`):** Full access—manage admin accounts, assign roles/permissions, configure invitation token expiry, monitor API sync health, view analytics/reports, inspect immutable audit logs.

---

## 3. Critical Business Rules & Workflows
* **University Data & Caching (BR-002 to BR-005):** Populate directory via free public APIs (Hipo, Univs, DEQAR, Edlink). Normalize, deduplicate, store source provenance (`provider`, `source_url`, `last_synced_at`), and serve from PostgreSQL cache so external API downtime never breaks search. Missing institutional fields (tuition, deadlines) must be explicitly marked unavailable—never fabricated.
* **AI Search & Chatbot (BR-023, BR-024):** Natural-language queries + conversational chat with source links/dates, explicit disclaimer (no guaranteed admission/visa), and direct "Talk to a Consultant" lead conversion CTA (`source: AI_SEARCH | AI_CHATBOT`).
* **Enquiry & Invitation-Linked Registration (BR-006 to BR-016, BR-030):**
  * "Know More" on university pages pre-attaches university context to the enquiry form.
  * Every enquiry generates a unique `reference_number` and enters the Customer Rep queue.
  * Rep email composer auto-generates a cryptographically random, single-use, expiring token (stored as a hash in `registration_invitations`) linked to `enquiry_id`.
  * Registering via `/auth/register?token=...` validates the token server-side and atomically links `student_user_id` to the original enquiry (existing accounts link via verified login without duplicates).
* **Qualification & Handover (BR-017 to BR-022):**
  * Only `QUALIFIED` leads can be transferred to an `APPLICATION_ADMIN` with mandatory handover notes.
  * Ownership transfers only upon `accept` by Application Admin; Customer Rep loses edit rights on transferred records.
  * Actual university applications happen outside FESHIA; Application Admins manually track internal stages (`Handover Accepted` → `Initial Consultation` → `Documents Requested` → `Documents Received` → `Application Preparation` → `Application Submitted` → `Awaiting University Decision` → `Offer Received` → `Additional Requirements Pending` → `Visa Guidance` → `Admission Completed` / `Not Proceeding` / `Closed`).
* **Audit & Privacy (BR-015, BR-016, BR-028, BR-029):** Record critical admin actions, lead transfers, ownership changes, and account links in `audit_logs`. Comply with NDPA/privacy rules.

---

## 4. PostgreSQL Database Schema (Core Tables)
* `users`: `id`, `name`, `email` (unique), `phone`, `password_hash`, `role`, `status`, `created_at`
* `student_profiles`: `id`, `user_id` (FK), `education_level`, `study_interest`, `preferred_destinations` (JSONB)
* `study_destinations`: `id`, `country`, `slug`, `description`, `tuition_info`, `cost_of_living`, `education_structure`, `visa_guidance`, `image_url`, `is_published`
* `universities`: `id`, `name`, `country`, `state_province`, `website`, `domain`, `overview`, `logo_url`, `is_featured`
* `university_sources`: `id`, `university_id` (FK), `provider`, `source_url`, `last_synced_at`
* `programmes`: `id`, `university_id` (FK), `course_name`, `level`, `requirements`, `tuition`, `intakes`
* `enquiries`: `id`, `reference_number` (unique), `student_user_id` (FK nullable), `full_name`, `email`, `phone`, `country_code`, `destination_country`, `university_id` (FK nullable), `programme_interest`, `study_level`, `intake`, `message`, `source`, `lead_status`, `assigned_rep_id` (FK nullable), `consent_given`, `created_at`
* `lead_activities`: `id`, `enquiry_id` (FK), `admin_id` (FK nullable), `student_id` (FK nullable), `type` (`CALL|EMAIL|MEETING|NOTE|STATUS_CHANGE|STUDENT_FOLLOWUP`), `notes`, `is_internal`, `follow_up_at`, `created_at`
* `email_records`: `id`, `enquiry_id` (FK), `sender_id` (FK), `recipient_email`, `subject`, `body`, `delivery_status`, `sent_at`
* `registration_invitations`: `id`, `enquiry_id` (FK), `token_hash` (unique), `expires_at`, `used_at`, `status` (`SENT|USED|EXPIRED`), `created_at`
* `prospect_transfers`: `id`, `enquiry_id` (FK), `from_rep_id` (FK), `to_app_admin_id` (FK), `handover_notes`, `status` (`PENDING|ACCEPTED|REJECTED`), `accepted_at`, `created_at`
* `application_records`: `id`, `enquiry_id` (FK unique), `owner_admin_id` (FK), `processing_status`, `important_dates` (JSONB), `internal_notes`, `updated_at`
* `appointments`: `id`, `student_id` (FK), `admin_id` (FK nullable), `scheduled_at`, `type`, `notes`, `status` (`PENDING|CONFIRMED|RESCHEDULED|CANCELLED`)
* `blogs`: `id`, `title`, `slug`, `content`, `excerpt`, `cover_image`, `author_id` (FK), `author_type` (`ADMIN|STUDENT`), `category`, `status` (`DRAFT|PENDING_REVIEW|APPROVED|REJECTED`), `rejection_reason`, `published_at`
* `faqs`: `id`, `question`, `answer`, `category`, `sort_order`, `is_published`
* `events`: `id`, `title`, `description`, `image_url`, `event_date`, `location_or_link`, `is_published`
* `cms_sections`: `id`, `section_key` (unique), `content` (JSONB), `updated_by` (FK), `updated_at`
* `notifications`: `id`, `recipient_id` (FK), `type`, `title`, `message`, `reference_id`, `is_read`, `created_at`
* `ai_conversations`: `id`, `user_id` (FK nullable), `session_id`, `query`, `response`, `sources` (JSONB), `created_at`
* `audit_logs`: `id`, `actor_id` (FK), `action`, `entity_type`, `entity_id`, `metadata` (JSONB), `created_at`

---

## 5. Structured NestJS API Endpoints (`/api/v1`)
* **Public (`/public`):** `GET /destinations`, `GET /destinations/:slug`, `GET /universities`, `GET /universities/:id`, `POST /enquiries`, `GET /blogs`, `GET /events`, `GET /faqs`, `GET /cms/:sectionKey`
* **AI (`/ai`):** `POST /ai/deep-search`, `POST /ai/chat`
* **Auth (`/auth`):** `POST /auth/login`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /auth/invitations/validate`, `POST /auth/register-invited`
* **Student (`/student`):** `GET /student/dashboard`, `GET /student/profile`, `PATCH /student/profile`, `GET /student/enquiries`, `GET /student/enquiries/:id`, `POST /student/enquiries/:id/follow-ups`, `GET /student/appointments/slots`, `GET /student/appointments`, `POST /student/appointments`, `PATCH /student/appointments/:id/cancel`, `GET /student/blogs`, `POST /student/blogs`, `PATCH /student/blogs/:id`
* **Customer Rep (`/crm`):** `GET /crm/stats`, `GET /crm/leads`, `GET /crm/leads/:id`, `PATCH /crm/leads/:id`, `POST /crm/leads/:id/activities`, `POST /crm/leads/:id/send-email`, `POST /crm/leads/:id/invitations/regenerate`, `POST /crm/leads/:id/transfer`
* **Application Admin (`/applications`):** `GET /applications/stats`, `GET /applications`, `GET /applications/:id`, `POST /applications/handovers/:transferId/accept`, `PATCH /applications/:id/status`, `POST /applications/:id/activities`
* **Article Admin (`/cms`):** `CRUD /cms/blogs`, `PATCH /cms/blogs/:id/moderate`, `CRUD /cms/events`, `CRUD /cms/faqs`, `PATCH /cms/faqs/reorder`, `PATCH /cms/sections/:sectionKey`
* **Super Admin (`/admin`):** `CRUD /admin/users`, `PATCH /admin/users/:id/status`, `GET /admin/audit-logs`, `GET /admin/reports/:type`, `GET /admin/settings`, `PATCH /admin/settings`, `POST /admin/universities/sync`

---

## 6. Mandatory Frontend Architecture Rules (`Frontend-dashboard.md`)
1. **Reuse First:** Always audit `src/components/ui/` (shadcn/ui), `src/components/`, `src/api/`, `src/hooks/`, and `src/store/` before creating any new component or helper. Compose existing primitives; never rewrite buttons, inputs, modals, tables, or loaders.
2. **Thin Route Orchestrators (Zero Page Cramming):** Keep `src/routes/**/index.tsx` and `$id.tsx` thin (~80–180 lines max). Extract KPI rows, filters, tables, modals, forms, types, and mappers into co-located `-components/` folders. Split any component exceeding ~200 lines.
3. **TanStack Start Routing:** Use `createFileRoute`, workspace `route.tsx` layouts with role guards, typed `Link`/`useNavigate`, and `validateSearch` for URL-driven pagination/filters.
4. **TanStack Query for All Server State:** All API calls live in `src/api/<domain>Api.ts` with centralized query key factories, envelope unwrapping in `queryFn`, and cache invalidation in `useMutation`. Never fetch in `useEffect`.
5. **Zustand / Jotai Strictly for Client State:** Use Jotai for atomic auth/session state and Zustand for multi-step UI workflows (e.g., AI chat drawer, enquiry modal context). Never duplicate server cache in client stores.
6. **Forms:** Use React Hook Form (or TanStack Form) + Zod wired to shared form-field wrappers, with `isSubmitting`/`isPending` disabled states and clean `reset()` on modal open/close.
7. **Strict Typechecking:** Always run `tsgo --noEmit` (never `tsc`) and ensure zero unused imports/variables.
```

You can copy or download `FESHIA_CONTEXT.md` into your Antigravity workspace to keep all agents aligned on the database schema, API contracts, RBAC rules, and TanStack Start frontend standards.