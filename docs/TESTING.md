# Verification strategy

The scenarios below describe planned marketplace coverage. See the [implementation report](IMPLEMENTATION_REPORT.md) for the executed checks and actual results. Prioritize a small number of high-value checks over arbitrary coverage percentages.

The `integration` Go build tag runs under the protected [database verification workflow](../backend/README.md). The runner provisions its own PostgreSQL 18 environment and checks the actual identity before seeding, diagnostic writes, test writes and down migrations. It verifies database constraints, audited invariants, purchase-preserving seed replay, transaction cleanup under independent connections, restricted login privileges and representative query plans. The Go CLI also checks persistent development reseed after restart and detects same-version schema drift using a read-only comparison. Race verification runs in Go's Linux container. These checks are independent of future checkout and browser purchase flows.

| Level | Cases |
|---|---|
| Go unit | Input validation, integer totals/limits, ranking policy, session expiration, quote signing and expiry, idempotency request hash |
| PostgreSQL integration | Migrations/seeds; exact/partial/typo query; filter combinations, stable pagination, unavailable offers; auth/session lifecycle; ownership; cart merge retry; price changes; successful and declined checkout; rollback; concurrent last key; same-key concurrent retries |
| React unit/component | Button/input accessibility, URL filters, API error mapping, search stale response, keyboard selection, cart updates and quote conflict, auth restoration |
| Playwright E2E | Homepage content → catalog/search → product → select seller → guest cart → register/sign in → quote → simulate payment → order/key → refresh/history; logout protected route; decline and retry; mobile purchase |
| Visual/manual | 390/768/1440/1920 CSS px, intermediate breakpoints, keyboard-only, focus, contrast, long titles, broken covers, empty/sold-out/error/loading states |

## Task 004 shell verification

Run the frontend independently with `npm run dev`. Test home and an unknown path in the browser. Confirm that the skip link and return-to-marketplace link move focus to main, that the header and footer expose named navigation, and that search, account and cart are disabled with accessible labels. Verify the 390×844, 768×1024, 1440×900 and 1920×1080 viewports and the widths around the shell breakpoints. Check browser zoom, reduced motion, overflow, the network panel and browser console.

Vitest covers primitive markup and route composition. The Chromium probe additionally exercised keyboard interaction and state behavior with a local-only primitive fixture. [Screenshots and recorded widths](screenshots/task-004/README.md) [Executed checks](IMPLEMENTATION_REPORT.md#task-004--frontend-ui-foundation)

## Task 005 catalog and homepage verification

Use `dbverify verify --confirm-disposable` for the PostgreSQL suite and add `--race` for Linux race detection. The tagged suite tests catalog ordering, pagination, null pricing, eligibility, the four providers, restricted reads and denied buyer data access. Run the existing frontend gates for parser, ProductCard and section rendering checks.

For browser verification, enroll a fresh Compose database, apply migrations, seed it, grant the runtime role and run the Go API. Point Vite at that server through `API_PROXY_TARGET`. Compare rendered content to the API, verify one fresh homepage request and one catalog request per page, and test keyboard navigation, loading, failure/retry and empty results. [Task 005 screenshots](screenshots/task-005/README.md) [Executed results](IMPLEMENTATION_REPORT.md#task-005--catalog--homepage-vertical-slice)

## Critical scenarios

- Two distinct authenticated accounts with one key left: concurrent checkout succeeds once, other gets a stock conflict. Exactly one assignment references the key and the unsuccessful cart stays intact. Test real PostgreSQL with separate connections and a barrier to align attempts.
- Same account, same checkout key/payload sent concurrently: one order, same ID returned by both; successful retry after cart clear or quote expiry still replays. Same key/different request returns 409. Forced DB error mid-transaction leaves no orphan order, no allocation, cart unchanged.
- Quote old price/stock: reject stale quote and display current data; no order created. Declined simulation leaves cart/stock unchanged. Retry only after explicit user action with new idempotency key.
- Account B requests account A order: 404, never key data. Anonymous checkout/history returns 401; missing/invalid CSRF mutation returns 403. No real credentials or keys in logs.
- `cyberpnk` and `red dead` return intended seeded games; invalid filters rejected; exact title outranks approximate; empty query behaves as catalog.
- Homepage backend section content changes without frontend rebuild; unavailable provider has isolated fallback. No hardcoded banner or product seed data in React.

## Local quality and release gate

Run the documented [frontend](../frontend/README.md) Oxc, type, architecture, test and build checks and the [backend](../backend/README.md) Go, sqlc and protected PostgreSQL workflows. Use scratch databases for rollback, reseed and drift probes. Run E2E smoke when a public vertical slice exists. Run locally before merging. GitHub workflows are deferred. Public deployment smoke: clean browser signup/login, search, one purchase, key/history, mobile. Verify startup, persistent DB after service restart, production cookie flags and no secret leakage. Attach actual test results and known limitations to README. Pin versions and commit lockfiles. Do not claim passing tests until run.

Follow [engineering standards](ENGINEERING_STANDARDS.md) for AAA, behavior-driven names, meaningful assertions and local code-quality checks. Use Go subtests/nonfatal checks instead of porting C# AssertionScope. Keep tests close to the owning package/slice; cross-module integration and E2E may live in app-level tests folders.

## Cross-cutting frontend checks

- Verify alias resolution, public API boundaries, line budgets, no inline named component props/types, no missing i18n keys, public error-code parity and unknown/network error fallbacks. Check static UI copy, including accessible names, resolves from English resources; backend content stays data-driven.
- Using a controlled test server, verify same-key simultaneous consumers share the in-flight query; a fresh query is reused after unrelated UI changes; debounced input/cancellation prevents stale search results; mutations invalidate only relevant keys; private cache does not survive account changes. Test intended refetch/retry behavior separately. Inspect network and React Profiler in representative production-like flows; keep StrictMode development checks enabled. Do not claim exact render counts across all environments.
