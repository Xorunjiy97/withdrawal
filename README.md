# Withdraw Test Task (React + Next.js)

Minimal implementation of a critical `Withdraw` UI flow using Next.js App Router, TypeScript, Zustand, and tests.

UI stack:
- Tailwind CSS
- shadcn/ui components (`Button`, `Input`, `Checkbox`, `Card`)

## Architecture (feature-first, OTC-like)

- `src/entities/withdraw` - domain types and API calls
- `src/features/withdraw/withdraw.tsx` - feature entry component
- `src/features/withdraw/withdraw.facade.ts` - UI orchestration and form state
- `src/store/withdraw/withdraw.store.ts` - global zustand store for async state and side effects
- `src/features/withdraw/components/*` - feature-local presentational components
- `app/v1/withdrawals/*` - mock API routes for local/dev E2E flow
- `src/shared/lib` - shared helpers (`idempotency`)

## Run

```bash
npm install
npm run dev
```

Open: `http://localhost:3000`

## Scripts

- `npm run dev` - start local development server
- `npm run build` - production build
- `npm run start` - start production server
- `npm run test` - run tests once with Vitest
- `npm run test:watch` - run tests in watch mode
- `npm run test:e2e` - run Playwright e2e test
- `npm run test:ci` - lint + unit test + build pipeline
- `npm run lint` - run Next.js linting

## Implemented Requirements

- `Withdraw` form fields:
  - `amount` (> 0)
  - `destination`
  - `confirm` checkbox
- submit button enabled only for valid form
- submit disabled during request (`loading`)
- API integration:
  - `POST /v1/withdrawals`
  - `GET /v1/withdrawals/{id}`
  - sends `idempotency_key` with create request
  - `409` mapped to user-friendly message
  - network errors return retry option without losing form values
  - on success, displays created withdrawal data and status
- UI resilience:
  - duplicate-submit guard in store (`status === "loading"`)
  - explicit UI states: `idle/loading/success/error`
- architecture/security:
  - Next.js App Router + TypeScript
  - Zustand for state management
  - no unsafe HTML rendering (`dangerouslySetInnerHTML` not used)
  - access token is **not** stored in `localStorage`

## Optional Implemented

- Last successful withdrawal restore after reload (up to 5 minutes) via `sessionStorage`.
- Playwright e2e:
  - happy-path submit
  - network error -> Retry -> success

## Architecture Trade-offs

- Zustand stores only async/network workflow state; field-level form state lives in React Hook Form.
- Local API routes (`app/v1/...`) are used to keep the test task fully runnable without external backend dependencies.
- Idempotency conflict handling is centralized in API client/store error mapping so UI only renders user-facing states.

## Production Hardening Notes

- Add request timeout + cancellation (`AbortController`) for slow networks.
- Add observability (structured logging + error tracking) for failed withdrawals.
- Add backend persistence and status transitions beyond the in-memory mock API.
- Extend CI e2e checks with trace/screenshot artifacts on failure for faster debugging.

## Auth/Security Note (Production Approach)

If authentication is added:
- keep access token in memory and use short-lived tokens
- keep refresh token in secure, `HttpOnly`, `Secure`, `SameSite` cookies
- renew sessions through backend, avoid exposing long-lived secrets to browser storage.

## Tests

Implemented:
- happy path submit
- API error path (`409 conflict`)
- duplicate submit protection while request is in-flight
