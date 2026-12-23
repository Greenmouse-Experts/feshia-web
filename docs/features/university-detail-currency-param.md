# University Detail Currency Query Parameter

- **Status:** Done
- **Completed:** 2026-12-23
- **Scope:** Frontend
- **Tracker:** [Implementation Status](../implementation/status.md)
- **Flows:** [University Discovery Flow](../flows/university-discovery-flow.md)

## Overview

Automatically appends the active display currency from `useCurrencyStore` as a `?currency=<CODE>` query parameter when fetching a single university via `GET /api/v1/public/universities/:id`. Falls back to `USD` if the store currency is missing or invalid.

## Key files

- `src/api/publicApi.ts` — Adds `resolveUniversityCurrency`, includes `currency` in `publicKeys.university(id, currency)`, and passes `params: { currency }` in `useUniversity(id)` using `useCurrencyStore((s) => s.currency)`.
- `src/store/currencyStore.ts` — Source of truth for the active display currency (defaults to `NGN` in `DEFAULT_COUNTRY`, updated by IP detection, persisted `localStorage`, or manual selection).

## Behavior & contracts

- **Endpoint:** `GET /api/v1/public/universities/:id?currency=<CODE>`
  - When `useCurrencyStore((s) => s.currency)` is a valid 3-letter ISO currency code (e.g. `NGN`, `GBP`, `EUR`, `USD`), it is trimmed, uppercased, and sent as `?currency=<CODE>`.
  - When missing, empty, or not a 3-letter code, it defaults to `USD`.
- **Cache key:** `publicKeys.university(id, currency)` returns `['public', 'university', id, currency]`, so changing currency in `useCurrencyStore` triggers a fresh fetch and caches per currency while preserving prefix invalidation (`['public', 'university']`) used in `src/api/adminApi.ts`.
- **Affected callers:**
  - `src/routes/_public/universities/$id.tsx` — Public university detail page.
  - `src/routes/admin/-components/TuitionFeesModal.tsx` — Admin tuition fee modal.

## Verification

- Ran `tsgo --noEmit` (with temporary `node_modules` symlink to the main repo):
  - Zero errors in `src/api/publicApi.ts`, `src/store/currencyStore.ts`, `src/routes/_public/universities/$id.tsx`, and `src/routes/admin/-components/TuitionFeesModal.tsx`.
  - Pre-existing unrelated `TS6133` unused-symbol errors remain in `src/routes/_public/talk-to-consultant.tsx`.
- Manual runtime verification checklist:
  1. Open `/universities/:id` with default currency (`NGN`) and confirm the network request hits `/api/v1/public/universities/:id?currency=NGN`.
  2. Switch currency via the footer selector (e.g. `GBP`) and confirm a new request hits `/api/v1/public/universities/:id?currency=GBP`.
  3. Clear/corrupt the currency value to empty/invalid and confirm it falls back to `?currency=USD`.

## Related bugs

- None yet.

## Limitations & follow-ups

- `useUniversitiesPage` / list endpoints (`GET /public/universities`) are not modified by this change; only single-university detail fetch (`useUniversity`) injects `?currency`.
- `src/routes/_public/universities/$id.tsx` renders `prog.tuition` directly from the API response.
