# Verification strategy

The scenarios below describe planned marketplace coverage. See the [implementation report](IMPLEMENTATION_REPORT.md) for the executed checks and actual results. Prioritize a small number of high-value checks over arbitrary coverage percentages.

The `integration` Go build tag runs under the protected [database verification workflow](../backend/README.md). The runner provisions its own PostgreSQL 18 environment and checks the actual identity before seeding, diagnostic writes, test writes and down migrations. It verifies database constraints, audited invariants, purchase-preserving seed replay, transaction cleanup under independent connections, restricted login privileges and representative query plans. The Go CLI also checks persistent development reseed after restart and detects same-version schema drift using a read-only comparison. Race verification runs in Go's Linux container.

| Level | Cases |
|---|---|
| Go unit | Input validation, integer totals/limits, ranking policy, session expiration, quote signing and expiry, idempotency request hash |
| PostgreSQL integration | Migrations/seeds; exact/partial/typo query; filter combinations, stable pagination, unavailable offers; auth/session lifecycle; ownership; cart merge retry; price changes; successful and declined checkout; rollback; concurrent last key; same-key concurrent retries |
| React unit/component | Button/input accessibility, URL filters, API error mapping, search stale response, keyboard selection, cart updates and quote conflict, auth restoration |
| Playwright E2E | Homepage content → catalog/search → product → select seller → guest cart → register/sign in → quote → simulate payment → order/key → refresh/history; logout protected route; decline and retry; mobile purchase |
| Visual/manual | 390/768/1440/1920 CSS px, intermediate breakpoints, keyboard-only, focus, contrast, long titles, broken covers, empty/sold-out/error/loading states |

## Task 004 shell verification

Run the frontend independently with `npm run dev`. Test home and an unknown path in the browser. Confirm that the skip link and return-to-marketplace link move focus to main, that the header and footer expose named navigation, and that account and cart are disabled with accessible labels. Search provides localized failure and retry states when the API is unavailable. Verify narrow, tablet and desktop viewports and the widths around the shell breakpoints. Check browser zoom, reduced motion, overflow, the network panel and browser console.

Vitest covers primitive markup and route composition. The Chromium probe additionally exercised keyboard interaction and state behavior with a local-only primitive fixture. [Screenshots and recorded widths](screenshots/task-004/README.md) [Executed checks](IMPLEMENTATION_REPORT.md#task-004--frontend-ui-foundation)

## Task 005 catalog and homepage verification

Use `dbverify verify --confirm-disposable` for the PostgreSQL suite and add `--race` for Linux race detection. The tagged suite tests catalog ordering, pagination, null pricing, eligibility, the four providers, restricted reads and denied buyer data access. Run the existing frontend gates for parser, ProductCard and section rendering checks.

For browser verification, enroll a fresh Compose database, apply migrations, seed it, grant the runtime role and run the Go API. Point Vite at that server through `API_PROXY_TARGET`. Compare rendered content to the API, verify one fresh homepage request and one catalog request per page, and test keyboard navigation, loading, failure/retry and empty results. [Task 005 screenshots](screenshots/task-005/README.md) [Executed results](IMPLEMENTATION_REPORT.md#task-005--catalog--homepage-vertical-slice)

## Critical scenarios

- Two distinct authenticated accounts with one key left: concurrent checkout succeeds once, other gets a stock conflict. Exactly one assignment references the key and the unsuccessful cart stays intact. Test real PostgreSQL with separate connections and a barrier to align attempts.
- Same account, same checkout key/payload sent concurrently: one order, same ID returned by both; successful retry after cart clear or quote expiry still replays. Same key/different request returns 409. Forced DB error mid-transaction leaves no orphan order, no allocation, cart unchanged.
- Quote old price/stock: reject stale quote and display current data; no order created. Declined simulation leaves cart/stock unchanged. Retry only after explicit user action with new idempotency key.
- Account B requests account A order: 404, never key data. Anonymous checkout/history returns 401; missing/invalid CSRF mutation returns 403. No real credentials or keys in logs.
- `Neon Harbr` returns the fictional Neon Harbor variants. Invalid filters are rejected, exact names outrank approximate matches and a blank query browses the catalog.
- Homepage backend section content changes without frontend rebuild; unavailable provider has isolated fallback. No hardcoded banner or product seed data in React.

## Local quality and release gate

Run the documented [frontend](../frontend/README.md) Oxc, type, architecture, test and build checks and the [backend](../backend/README.md) Go, sqlc and protected PostgreSQL workflows. Use scratch databases for rollback, reseed and drift probes. Run E2E smoke when a public vertical slice exists. Run locally before merging. GitHub workflows are deferred. Public deployment smoke: clean browser signup/login, search, one purchase, key/history, mobile. Verify startup, persistent DB after service restart, production cookie flags and no secret leakage. Attach actual test results and known limitations to README. Pin versions and commit lockfiles. Do not claim passing tests until run.

Follow [engineering standards](ENGINEERING_STANDARDS.md) for AAA, behavior-driven names, meaningful assertions and local code-quality checks. Use Go subtests/nonfatal checks instead of porting C# AssertionScope. Keep tests close to the owning package/slice; cross-module integration and E2E may live in app-level tests folders.

## Cross-cutting frontend checks

- Verify alias resolution, public API boundaries, line budgets, no inline named component props/types, no missing i18n keys, public error-code parity and unknown/network error fallbacks. Check static UI copy, including accessible names, resolves from English resources; backend content stays data-driven.
- Using a controlled test server, verify same-key simultaneous consumers share the in-flight query; a fresh query is reused after unrelated UI changes; debounced input/cancellation prevents stale search results; mutations invalidate only relevant keys; private cache does not survive account changes. Test intended refetch/retry behavior separately. Inspect network and React Profiler in representative production-like flows; keep StrictMode development checks enabled. Do not claim exact render counts across all environments.

## Task 006 catalog search verification

- Run the six frontend quality gates and the backend formatting, architecture, vet, sqlc, unit and build checks. Use `go run ./cmd/dbverify verify --confirm-disposable --goose goose` from `backend/` for the PostgreSQL 18 suite. Add `--race` to run the tagged Go race suite in the supported Linux image.
- The integration fixtures exercise rank classes, literal wildcard characters, suggestions parity, every sort mode, visibility, combined filters, null prices, restricted grants and bounded pool acquisition. Use PostgreSQL `EXPLAIN (ANALYZE, BUFFERS)` against the existing protected 3,000-variant performance fixture. Selectivity and index decisions vary by fixture size and planner statistics.
- The browser script uses the seeded Go API through Vite. Provision a disposable PostgreSQL 18 database with the existing migration, grant and seed workflow. Build and run Vite preview with `API_PROXY_TARGET` pointing to the scratch Go server. Install Playwright and its Chromium in a temporary directory outside the project. From `frontend/`, run `node scripts/verify-catalog-browser.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>`. The script covers filtering, all sort modes, URL history, modal keyboard behavior, suggestion debounce and aborted requests. Its only filesystem output is screenshots in the supplied directory.

### Filter UX refinement

With the built frontend running in Vite preview, run `node scripts/verify-filter-refinement.mjs <vite-origin> <temporary-playwright-entrypoint>` from `frontend/`. The script intercepts catalog and filter HTTP reads for deterministic selection and price timing. Its fixtures contain groups of 7, 8, 9 and 60 options. It verifies cancellation, rapid selections, the native sorting picker, search and disclosure, URL history, price validation, focus, and the mobile dialog at the four reference widths.

### Final catalog UI polish

Run `node scripts/verify-catalog-polish.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>` against the built frontend in Vite preview. The smoke supplies synthetic catalog and suggestion responses and captures three visual states. It checks empty-page recovery, compact price labels, exact popup alignment, wheel and touch scrolling, keyboard visibility and the clear button at 390, 768, 1440 and 1920px. [Screenshot evidence](screenshots/task-006-polish/README.md)

The catalog smoke also checks a single populated page, both pagination directions, and a short results column with the pager centered at its bottom. The filter refinement smoke checks typed dot amounts, comma amounts pasted through Chromium's clipboard, and incomplete, crossed and invalid amounts that leave the catalog query unchanged.

## Task 007 product details verification

- The PostgreSQL suite uses the restricted runtime role to verify all five product types, summary and search parity, published sibling visibility, offer order and pool acquisition deadlines. Run the existing protected `dbverify verify` workflow, including its `--race` mode.
- Use the Task 006 scratch Go API, PostgreSQL and Vite preview setup. Run `node scripts/verify-product-detail-browser.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>` from `frontend/`. Check fresh request counts, direct links, browser history, seller selection and viewport widths. The browser replaces the detail response during the targeted refresh check to recreate a seller losing stock without mutating inventory. Run the existing catalog browser script to also cover global suggestion selection and request cancellation.
## Task 007.5 mobile catalog toolbar

Use the existing seeded Go API and Vite preview setup. Run `node scripts/verify-mobile-catalog-toolbar.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>` from `frontend/`. The smoke checks equal toolbar geometry, native sorting, named chips, removals, pagination reset, Clear all, Back and Forward, and the still-open filter dialog at 320, 390 and 430px. [Mobile captures](screenshots/task-007-5/README.md)

## Primary navigation active state

With the same seeded setup, run `node scripts/verify-navigation-browser.mjs <vite-origin> <temporary-playwright-entrypoint>` from `frontend/`. The script compares the computed active border and `aria-current` after filtered catalog navigation, history traversal, direct entry and refresh on desktop and touch-emulated mobile. The desktop case leaves the pointer over Marketplace on return to Catalog.

## Task 008 buyer authentication

The tagged database verification covers duplicate registration, exact Unicode and whitespace passwords, independent and rotated sessions, expiration, inactive buyers, digest privileges and logout. Unit checks cover malformed JSON, rate bounds, origin and CSRF handling, production cookie flags and account-cache cleanup. Run `node scripts/verify-auth-browser.mjs <vite-origin> <temporary-playwright-entrypoint>` against a marked disposable database and the Go API configured with `AUTH_MODE=development` and the Vite origin. The Chromium script verifies mobile and desktop forms, refresh, multiple tabs, account switching and error recovery using synthetic buyers.

For session request counts, run the script with `production` as the third argument against `npm run preview` after `npm run build`, then with `development` against `npm run dev`. Both runs expect a single completed session response on cold load and reload, zero responses on fresh route transitions and after local auth mutations, and one authoritative response in a receiving tab. The production startup check rejects aborted requests. The development check tracks StrictMode aborts separately from completed responses. A targeted test holds a real pre-switch response to verify cancellation when another tab changes accounts. A separate stale-focus check revokes the session through the API and verifies that the frontend detects it without a tab notification. The longer browser script shares a live two-tab fixture across these checks.

## Task 009 shopping cart

Run the protected backend `go run ./cmd/dbverify verify --confirm-disposable` workflow and its `--race` mode. The PostgreSQL suite uses the restricted login to verify lazy cart creation, concurrent first additions and replay, payload conflict, partial merge, price snapshots, version changes, owner isolation, expiry and unchanged inventory. Go tests cover strict inputs and quantity limits. Vitest covers storage schema and intent validation, partial snapshot removal, account keys and protection against older replay responses.

Run `node scripts/verify-cart-browser.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>` from `frontend/` with Vite preview, the real Go API and a seeded disposable PostgreSQL database. The configured auth origin must match Vite. The script simulates a lost response after a real merge commit, checks the same key and payload on retry, switches accounts, and verifies persisted and cross-tab cart updates and request counts. The browser cases also cover seller selection, Origin and CSRF rejection, quantity changes, empty state and layout at 390, 768, 1440 and 1920px. [Screenshots](screenshots/task-009/README.md)

Run `node scripts/verify-quick-add-browser.mjs <vite-origin> <temporary-playwright-entrypoint>` against the same disposable setup. The script checks price and offer parity across live catalog, search, suggestions and homepage responses, guest and signed-in adds, stock and quantity limits, focus, touch size, independent card navigation and request counts. It supplies one stale catalog response to test rejection of the displayed offer by the real cart API. The PostgreSQL suite tests equal-price ordering, seller fallback for subsequent reads, sold-out summaries and restricted access.

The ProductCard tests also cover an older API payload that omits `lowestPricedOfferId`. Verify that those summaries still render on home, catalog and search and navigate to product details. Quick Add appears only when the server supplies the ID of an available offer.

The quick-add and cart browser scripts also verify that known exhausted offers send no cart requests, a different seller has its own addable quantity, reload preserves the disabled state, and removal restores eligibility. The cart script signs out after merging a populated cart and confirms that the same buyer regains the account cart on sign-in. The stale-read case checks that a rejected addition preserves the confirmed cart response.

## Task 010 checkout and orders

Run `go run ./cmd/dbverify verify --confirm-disposable --race` from `backend/`. Tagged tests cover multi-seller and multi-unit purchase, concurrent same-key replay and last-key competition, expiry and replay, price changes in both directions, rollback after a payment constraint failure, historical snapshots, key counts and privileged access boundaries. The EXPLAIN script includes checkout's bounded key-selection and owner-history patterns. Run the normal backend and frontend quality gates as well.

With the same disposable PostgreSQL, Go API and Vite preview setup as cart, configure a separate signing secret and matching auth origin. From `frontend/`, run `node scripts/verify-checkout-browser.mjs <vite-origin> <temporary-playwright-entrypoint> <screenshot-directory>`. The script commits two disposable purchases for a synthetic buyer. It verifies guest redirect and merge, CSRF, changed-cart quote renewal, decline, retry after history navigation, and cart and order reconciliation when reload discards an uncertain confirmation. It checks owner-only key reveal and copy, clearing revealed keys on a cross-tab account switch, and viewport overflow. The cart regression script also cancels real PATCH and DELETE responses after commit and checks that the UI reconciles authoritative counts. [Screenshots](screenshots/task-010/README.md)

## Task 010.2 checkout and orders refinement

Run the checkout browser script against a fresh disposable fixture in each mode. Pass `production` as the fourth argument when serving `npm run preview` or `development StrictMode` when serving `npm run dev`. The scenario holds the initial quote request to check the loading layout, then verifies one quote and one order-history reconciliation after guest merge, no confirmation before an explicit action, and no quote on focus or payment selection. It also checks explicit renewal, decline, lost confirmation, reload review, and key reveal and copy directly on Purchase Completed. The browser captures Checkout, Purchase Completed, Payment Declined, My Orders and Order Details before revealing keys. Run the existing tagged PostgreSQL scope to verify preview size, aggregate quantity, unchanged historical prices, ownership and migration rollback. [Updated screenshots](screenshots/task-010-2/README.md)

## Task 010.3 Account dropdown

The live auth browser script checks the authenticated Account disclosure at 1440px and with touch at 390px. It checks matching action geometry, hover, keyboard focus, Escape and focus return, outside interaction, panel fit at 320px, My orders navigation and browser Back. It verifies zero new session requests during those interactions, then runs the existing logout, account switching and return-path regressions. Use the same seeded disposable fixture and `node scripts/verify-auth-browser.mjs <vite-origin> <temporary-playwright-entrypoint> production` command as Task 008.

## Task 011 Neon fixtures and production image

The guarded `go run ./cmd/dbverify verify --confirm-disposable --race` command tests demo target refusal and runs the same fixture body inside a disposable PostgreSQL transaction. It checks launch inventory, banner and Best Sellers timing, continued sold-out and inactive fixtures, and preservation of a purchase and its SOLD key across replay. The verification transaction is rolled back before the ordinary disposable seed checks.

Build the image from the repository root with `docker build -t marketplace-task011:local .`. For local browser verification, connect the image to a seeded disposable database with the restricted runtime login. Publish its HTTP port to IPv4 loopback, set `AUTH_MODE=development` and configure `AUTH_ORIGIN` to the exact published origin. Run the existing auth and checkout browser scripts against that origin. Check direct SPA URLs, assets, JSON API errors and termination with SIGTERM. [Render deployment and public smoke checks](DEPLOYMENT.md)

## Task 012 production QA

Build with `docker build -t marketplace-task012:local .`. Run against a seeded disposable PostgreSQL instance with the restricted runtime login. For the production test, put a local HTTPS proxy in front of the image's HTTP port. Set `AUTH_MODE=production` and set `AUTH_ORIGIN` to that exact `https://localhost:<port>` URL. Run `node frontend/scripts/verify-production-qa-browser.mjs <local-https-origin> <temporary-playwright-entrypoint>` from the repository root. The test allows a self-signed certificate for this local host and creates a synthetic buyer.

The browser holds cart writes to check each row's pending state, the confirmed subtotal, layout height and checkout availability. It covers guest preview failures, queued account edits, a real stock rejection, fresh registration, the secure session cookie, logout, login, and missing, invalid and stale CSRF credentials. The Go transport test correlates Origin denials with sanitized request logs and verifies HTTPS browser Origin validation through an HTTP proxy hop. The protected PostgreSQL suite covers expired sessions and the existing cart and checkout rules. [Task 012 review](PRODUCTION_QA_REVIEW.md)
