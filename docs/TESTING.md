# Verification strategy

The scenarios below describe planned marketplace coverage. See the [implementation report](IMPLEMENTATION_REPORT.md) for Task 001 checks and actual results. Prioritize a small number of high-value checks over arbitrary coverage percentages.

| Level | Cases |
|---|---|
| Go unit | Input validation, integer totals/limits, ranking policy, session expiration, quote signing and expiry, idempotency request hash |
| PostgreSQL integration | Migrations/seeds; exact/partial/typo query; filter combinations, stable pagination, unavailable offers; auth/session lifecycle; ownership; cart merge retry; price changes; successful and declined checkout; rollback; concurrent last key; same-key concurrent retries |
| React unit/component | Button/input accessibility, URL filters, API error mapping, search stale response, keyboard selection, cart updates and quote conflict, auth restoration |
| Playwright E2E | Homepage content → catalog/search → product → select seller → guest cart → register/sign in → quote → simulate payment → order/key → refresh/history; logout protected route; decline and retry; mobile purchase |
| Visual/manual | 390/768/1440/1920 CSS px, intermediate breakpoints, keyboard-only, focus, contrast, long titles, broken covers, empty/sold-out/error/loading states |

## Critical scenarios

- Two distinct authenticated accounts with one key left: concurrent checkout succeeds once, other gets a stock conflict; exactly one order item references the key; unsuccessful cart intact. Test real PostgreSQL, separate connections, barrier to align attempts; repeat several times.
- Same account, same checkout key/payload sent concurrently: one order, same ID returned by both; successful retry after cart clear or quote expiry still replays. Same key/different request returns 409. Forced DB error mid-transaction leaves no orphan order, no allocation, cart unchanged.
- Quote old price/stock: reject stale quote and display current data; no order created. Declined simulation leaves cart/stock unchanged. Retry only after explicit user action with new idempotency key.
- Account B requests account A order: 404, never key data. Anonymous checkout/history returns 401; missing/invalid CSRF mutation returns 403. No real credentials or keys in logs.
- `cyberpnk` and `red dead` return intended seeded games; invalid filters rejected; exact title outranks approximate; empty query behaves as catalog.
- Homepage backend section content changes without frontend rebuild; unavailable provider has isolated fallback. No hardcoded banner or product seed data in React.

## Local quality and release gate

Define and document actual commands after scaffold: frontend Oxfmt/Oxlint/typecheck/design-token and import-boundary checks/unit/build; Go fmt/vet/test, integration against migrated PostgreSQL; sqlc generation drift check; E2E smoke on local stack. Run locally before merging. GitHub workflows are deferred. Public deployment smoke: clean browser signup/login, search, one purchase, key/history, mobile. Verify startup, persistent DB after service restart, production cookie flags and no secret leakage. Attach actual test results and known limitations to README. Pin versions and commit lockfiles. Do not claim passing tests until run.

Follow [engineering standards](ENGINEERING_STANDARDS.md) for AAA, behavior-driven names, meaningful assertions and local code-quality checks. Use Go subtests/nonfatal checks instead of porting C# AssertionScope. Keep tests close to the owning package/slice; cross-module integration and E2E may live in app-level tests folders.

## Cross-cutting frontend checks

- Verify alias resolution, public API boundaries, line budgets, no inline named component props/types, no missing i18n keys, public error-code parity and unknown/network error fallbacks. Check static UI copy, including accessible names, resolves from English resources; backend content stays data-driven.
- Using a controlled test server, verify same-key simultaneous consumers share the in-flight query; a fresh query is reused after unrelated UI changes; debounced input/cancellation prevents stale search results; mutations invalidate only relevant keys; private cache does not survive account changes. Test intended refetch/retry behavior separately. Inspect network and React Profiler in representative production-like flows; keep StrictMode development checks enabled. Do not claim exact render counts across all environments.
