# University Discovery Flow

- **Status:** Partial
- **Last updated:** 2026-12-23
- **Tracker:** [Implementation Status](../implementation/status.md)
- **Flows Index:** [App Flows](README.md)
- **Features:** [University Detail Currency Query Parameter](../features/university-detail-currency-param.md)

## Journey

1. **Currency initialization** (`Live`) — On mount, `src/routes/__root.tsx` calls `useCurrencyStore.getState().initialize()`, loading persisted state from `localStorage` or detecting country/currency by IP (defaulting to `NGN` in `DEFAULT_COUNTRY`).
2. **Browse directory** (`Live`) — User visits `/universities` (`src/routes/_public/universities/index.tsx`) and filters universities, courses, careers, or destinations.
3. **Open university detail** (`Live`) — User navigates to `/universities/$id` (`src/routes/_public/universities/$id.tsx`). `useUniversity(id)` reads `currency` from `useCurrencyStore` and calls `GET /api/v1/public/universities/:id?currency=<CODE>` (defaulting to `USD` if unavailable or invalid). See [University Detail Currency Query Parameter](../features/university-detail-currency-param.md).
4. **Switch display currency** (`Live`) — User changes country/currency in the public footer (`src/components/layout/PublicFooter.tsx`). Because `currency` is part of `publicKeys.university(id, currency)`, TanStack Query refetches the university detail for the new currency.
5. **Enquire or visit official website** (`Live`) — User opens the enquiry modal or clicks the gated official website link.
6. **Admin tuition fee inspection** (`Live`) — Admins opening `TuitionFeesModal` (`src/routes/admin/-components/TuitionFeesModal.tsx`) also fetch via `useUniversity(university.id)`.
7. **Full directory currency injection** (`Planned`) — Propagate `?currency` to list/search endpoints if required by the backend.
