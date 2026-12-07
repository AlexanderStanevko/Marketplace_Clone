# Implementation report

## Task 001 — Project Foundation (2026-12-04)

### Scope and implementation

Initialized independently runnable React/Vite and Go applications and a separate local PostgreSQL service. The root route displays the Go API's liveness through Vite's development proxy. The page has localized loading, success and error states, an explicit retry and a fallback for unknown routes. The API exposes `GET /api/v1/health` and `GET /healthz`, plus HEAD support through the standard Go mux. The database starts with an empty application schema.

The Day 1 roadmap also mentions migrations and a public demo. Task 001 limits delivery to a local foundation. Database modeling, PostgreSQL connections and readiness, marketplace features and deployment remain future roadmap work.

### Architecture and design decisions

- The frontend uses FSD public entry points. The health page owns its request validation, stable query key, freshness policy and UI. App owns routing, StrictMode and the single QueryClient. Shared owns the Axios transport, HTTP configuration and typed English locales. TypeScript paths resolve `@/` in Vite and Vitest. The local architecture check verifies layer direction and public imports.
- TanStack Query owns the health state and shares in-flight work across consumers. It forwards cancellation to Axios, caches the result as fresh for 30 seconds and preserves the usual stale-query revalidation behavior. Retry after an error is explicit. Manual fetch effects and duplicated UI state would add another lifecycle and were omitted.
- Go uses a composition root, a small health module and platform packages. The standard ServeMux handles method routing, reusable responses produce a safe JSON envelope, and middleware attaches a request ID and writes structured logs. The process handles interrupt and termination signals and allows active requests up to 10 seconds to finish. A router framework and service or repository abstraction would add layers without a workload at this stage.
- The shared error registry records stable codes and HTTP statuses. Tests check the Go status mapping and validate complete typed frontend English translations. Native typed mirrors keep both applications independent at runtime. Code generation was deferred for the three-code registry. The API is same-origin in the browser, which avoids a separate browser API URL and CORS configuration.
- Compose keeps PostgreSQL separate from the Go process. It binds the host port to loopback, requires credentials through environment configuration, uses a named volume at the PostgreSQL 18 data parent and gates startup on a TCP health check. The app can start before PostgreSQL.
- The original CSS loads once. The check allows the existing modal shadow declaration in `borders.css` as a documented exception and validates colors and variables used by the new CSS Module.

### Dependencies and files

- Frontend runtime pins React/React DOM 19.3.1 for rendering, React Router 8.5.3 for routing, TanStack Query 5.108.4 for server state, Axios 1.22.0 for HTTP and i18next 27.2.10 plus react-i18next 18.0.3 for typed localization.
- Development pins Vite 8.4.1 and its React plugin 6.3.1, TypeScript 6.0.3 and runtime type packages, Vitest 5.1.2 with jsdom and Testing Library for UI tests, and Oxlint 1.96.0 and Oxfmt 0.81.0 for lint and import-sorting format checks. The architecture script reuses the TypeScript parser. [Oxc formatter sorting configuration](https://oxc.rs/docs/guide/usage/formatter/sorting)
- Backend uses only the Go standard library, so `go mod tidy` requires no `go.sum`. PostgreSQL uses the official `postgres:18` image. Temporary Playwright and OpenAPI validation tools ran outside the repository and added no project dependencies.
- `frontend/` gained the npm/Vite/TypeScript/Oxc configs, HTML entry, `src/app/`, `src/pages/health/`, shared API/config/i18n modules, tests and `scripts/check-architecture.mjs`. `backend/` gained `go.mod`, server entry and lifecycle, health handler, configuration, HTTP platform code and tests.
- Root Compose and environment templates, `contracts/error-codes.json` and `contracts/openapi.yaml` establish the integration contract. The root and app READMEs, API, decision, design and testing docs were updated. The existing assignment and audit documentation were retained. All 12 starter CSS files match their pre-edit SHA-256 hashes.
- Commit `8a71ab0` contains the npm manifest and lockfile. Other Task 001 changes remain in the working tree for review, alongside the preexisting uncommitted repository baseline.

### Verification

Executed on Windows with Node 24.23.0, npm 11.21.3, Go 1.27.4, Docker Engine 29.10.1 and Compose 5.8.1. The Linux race run used the official Go 1.26 Bookworm image.

| Commands | Actual result |
|---|---|
| `npm view` and npm registry metadata queries, `npm install --strict-peer-deps --no-audit --no-fund`, `npm ci --strict-peer-deps --no-audit --no-fund`, `npm ls --depth=0`, `npm audit` | Peer constraints resolved and the clean lockfile install succeeded. Audit reported zero known vulnerabilities at the time of the check. |
| `npm run format`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run check:architecture` | All passed. The architecture check scanned 44 source/style files. |
| `npm run test`, `npm run build` | Seven tests passed across two suites. They covered accessible health states, retry, malformed responses, request sharing, cancellation, safe error localization and contract coverage. The production build completed with 131.08 kB gzipped JavaScript and 1.66 kB gzipped CSS. |
| `gofmt -w` and `gofmt -l` on all Go sources, `go mod tidy`, `go vet ./...`, `go test ./...`, `go test -count=1 -v ./...`, `go build ./...` | Formatting, analysis, tests and compilation passed. The largest handwritten Go file was 66 lines. Tests covered settings, JSON errors and parity, both liveness routes, safe correlated logs and draining an active HTTP request during shutdown. |
| `go test -race ./...` on Windows, then `docker run --rm --mount <read-only-repo-mount> --workdir /workspace/backend golang:1.26-bookworm go test -race -count=1 ./...` | The Windows attempt reported that cgo was disabled. The Linux race run passed. |
| `go run ./cmd/server`, `npm run dev -- --strictPort`, `npm run preview -- --host 127.0.0.1 --strictPort`, `curl.exe` and `node smoke.mjs` with headless Edge via Playwright | Direct GET and HEAD and proxied GET and unsupported-method responses matched the API. Browser smoke verified localized recovery with an injected HTTP 500, same-origin retry against Go and navigation from the unknown-route page. The development check at 390 px and each production-preview check at 390, 768, 1440 and 1920 px completed one health request per load. The page used the original computed background token and had no horizontal overflow at those widths. |
| `docker desktop start --timeout 120`, `docker compose -p marketplace-foundation-smoke config --quiet`, `docker compose -p marketplace-foundation-smoke up -d --wait --wait-timeout 100`, `docker compose ps`, container `psql`, `docker inspect`, `docker volume inspect` and `docker restart` | The engine was initially unavailable. PostgreSQL 18.7 reached healthy, accepted SQL, had zero tables in the public schema and retained its cluster identifier after restart with the named volume mounted. |
| Temporary Swagger Parser validation, `Get-FileHash`, `git diff --check` and `git check-ignore` | OpenAPI 3.1 validated. The starter style hashes matched. Git found no whitespace errors and ignored local environment and build files. |

During setup, the first lint and architecture runs identified a non-semantic status element, an inline test import type and the existing raw modal-shadow token. The code and rules were corrected and rerun. A clean install attempted while Vite held its Windows native binding returned `EPERM`. After stopping the development server, the same lockfile install passed. Explicit file extensions resolved the initial Vite native config loader warnings. The local smoke-test processes and container were stopped after verification. The smoke-test volume was retained.

### Security, performance and remaining work

Both servers and the database port bind locally by default. The API sends `no-store`, `nosniff` and a generated request ID. Request logs include the matched route and status and exclude query values and request bodies. The frontend displays localized messages derived from recognized codes. PostgreSQL smoke credentials were ephemeral process inputs and remain outside the repository. Browser request counts describe the tested fresh loads. Stale health data can revalidate later, and manual retry intentionally starts a new request.

Database readiness, deployed networking, marketplace behavior and marketplace end-to-end coverage remain outside this task. The local browser smoke was run as a temporary check. The repository has replayable Vitest and Go suites.

### AI-assisted implementation

Codex reviewed the repository baseline, implemented the foundation, diagnosed verification failures and ran the checks above. The available Task 001 user prompts, reboot continuation and assistant responses come from the native saved session. No conversation text required redaction in the reviewed export. Earlier planning is referenced in the original documents, but its source conversation was unavailable in the accessible project session archives. Use the manual export instructions to append the original session if it is available in its originating client. [Task 001 transcript](ai-logs/001_1_project-foundation.md) · [AI history instructions](ai-logs/README.md)

## Foundation follow-up — Remove application health check (2026-12-04)

Removed the temporary React health page, query, API client call, localized copy, styles and UI tests. The root route now renders a localized marketplace heading and the not-found page links back to it. Go no longer registers either liveness route. The demo handler, paths and tests were removed. The generic JSON `NOT_FOUND` response, safe logging, request ID, error translation and graceful shutdown still have coverage. The browser makes no API requests to render the shell.

The application keeps its existing providers, transport configuration, Vite proxy, design tokens and PostgreSQL Compose startup check. The Axios transport is available for future marketplace callers. Removing the router or the database startup check would affect foundation configuration independent of the demonstration. The public registry no longer advertises the 405 code used by the demo and the OpenAPI scaffold has no registered paths. Removed Testing Library and jsdom from the npm manifest and lockfile because the deleted UI suite was their only caller. The remaining Vitest suite runs under Node. No dependencies were added.

Updated the frontend app and shared localization, Go composition root and HTTP platform, shared contracts, startup instructions, architecture, roadmap and verification docs. Earlier task results remain above as historical evidence. Codex performed the cleanup and verification. The [follow-up transcript](ai-logs/001_2_remove-health-check.md) comes from the same native Codex session, with the original Task 001 portion preserved separately. The follow-up required no transcript redactions.

| Commands | Actual result |
|---|---|
| `npm uninstall --save-dev @testing-library/dom @testing-library/react jsdom --no-audit --no-fund`, `npm run format`, `npm ci --strict-peer-deps --no-audit --no-fund`, `npm install --strict-peer-deps --no-audit --no-fund`, `npm ls --depth=0` | Uninstall and formatting succeeded. Windows blocked the in-place clean install on a locked Oxlint binary. The workspace install recovered with warnings about locked backups under ignored `node_modules/`. A clean install from the updated lockfile passed in a temporary copy. |
| `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run check:architecture`, `npm run test`, `npm run build` | Passed in the checkout and in the clean copy. Three API error tests passed, the architecture check scanned 34 source/style files, and the production build was refreshed. |
| `gofmt -w`, `gofmt -l`, Go source line-count check, `go vet ./...`, `go test -count=1 ./...`, `go build ./...` | Passed. The largest handwritten Go file was 60 lines. |
| `docker run --rm --mount <read-only-repo-mount> --workdir /workspace/backend golang:1.26-bookworm go test -race -count=1 ./...` | The remaining Go suite passed with the race detector. |
| `node marketplace-remove-health-smoke.mjs` with headless Edge via Playwright | Started Go and Vite on temporary loopback ports. Both retired Go URLs returned JSON 404, and Vite forwarded the retired API URL's 404. The root rendered the localized title, the not-found link navigated home, and the browser made zero API requests during that navigation. This was a temporary smoke check, with no retirement-specific test suite added. |
| Temporary Swagger Parser validation and `git diff --check` | OpenAPI 3.1 validated with zero paths, and no whitespace errors were reported. Git confirmed Compose and starter style files were identical to the baseline. PostgreSQL was not restarted for this change. |

## Foundation follow-up — Align the Go module with origin (2026-12-04)

Updated `backend/go.mod` and the imports in `backend/cmd/server/main.go` and `backend/internal/platform/httpserver/router_test.go` to use `github.com/AlexanderStanevko/Marketplace_Clone/backend`. Both Git origin URLs already pointed to `Marketplace_Clone`. The SSH alias resolves to `github.com`, so the module uses the GitHub hostname and retains its `/backend` subdirectory. This rename changed package identity only and added no dependencies.

`git remote get-url origin`, `git remote get-url --push origin` and `ssh -G github-personal` verified the local remote configuration. The repository scan found no remaining active references to the previous repository name. `gofmt -l`, the 150-line check, `go list -m`, `go list ./...`, `go mod tidy -diff`, `go vet ./...`, `go test -count=1 ./...`, `go build ./...` and `git diff --check` passed. The packages resolve under the renamed module, and the largest handwritten Go file remains 60 lines. Frontend and database verification were outside this package-path change.

Codex applied and verified the rewrite. The [module rename transcript](ai-logs/001_3_go-module-origin.md) preserves the original interaction from the native archive.

## Foundation follow-up — Format and order the AI logs (2026-12-04)

Renamed the three existing transcripts to `<stage>_<order>_<description>.md` and recorded this follow-up as Stage 001, order 4. Each original message keeps its role heading and sits inside one GitHub Markdown alert. User prompts use Tip, and assistant replies and progress updates use Important. This changes presentation while preserving the original language, text and chronology, including references quoted from earlier conversations.

Updated the [transcript index](ai-logs/README.md), the report's transcript links and the convention in `AGENTS.md`. A temporary Node script checked all 21 earlier messages against the native session archive and verified each full alert body. Filename, link, secret-pattern and `git diff --check` checks passed. This change only affected documentation. [Formatting follow-up transcript](ai-logs/001_4_format-ai-logs.md)

## Task 003 — Database and Data Access Foundation (2026-12-04)

### Completed scope

Implemented Section 17 of the revision 1.5 domain roadmap on PostgreSQL 18.7. Seven Goose migrations create the reference (3), catalog (8), marketplace/inventory (3), identity (2), cart (2), order/payment/replay (5) and homepage (2) tables. The verified application count is **25**, excluding Goose's bookkeeping and read views. The database has `pg_trgm` and 10 enums. The existing HTTP surface still consists of the generic fallback. Marketplace endpoints and all buyer workflows remain future tasks.

- **Integrity.** UUID defaults, bounded EUR minor units, paired nullable reference prices, explicit key status and sale timestamps, canonical email, digest lengths, cart limits, order line totals, scoped replay, referential restrictions and banner windows are enforced in SQL. Both sides of a key assignment use composite foreign keys carrying the selected offer. The audit checks subtype compatibility and completeness, semantic variants, covers, key states and counts, order totals, payment consistency, and homepage configuration. It reports rule labels and counts without exposing key or buyer data.
- **Internal reads and transactions.** Four views supply shared catalog and offer eligibility. Six named sqlc queries return catalog and reference data, seller offers, available counts and the lowest purchasable price. A visible variant with no eligible stock has no price row. The transaction callback gets a single executor usable by sqlc. It commits once, rolls back failures, and uses a separate bounded cleanup context after cancellation. Explicit application transactions and a repeatable SQL audit handle cross-table rules that require more than a row constraint. This avoids generic triggers and a second schema.
- **Operations and security.** Goose 3.26.0 and sqlc 1.31.1 are pinned development binaries. pgx 5.13.0 is a Go dependency. With `DATABASE_URL` configured, the Go process uses pgxpool, verifies connectivity before listening and closes the pool after HTTP drain. The shell can start with the URL unset. Per-connection statement, lock and idle-transaction limits bound server execution. Callers still propagate context deadlines for execution and pool acquisition. The optional runtime grants separate catalog reads from the migration owner and exclude credential, inventory-key and DDL privileges. The task explicitly supersedes the roadmap's retired HTTP probe references.
- **Fixtures.** The insert-only psql seed reserves stable UUIDs and validates the whole transaction before commit. The verified fixture has 7 catalog items, 10 variants, 5 sellers, 12 offers, 17 keys, 2 completed orders, 4 sections and 3 banners. It includes both gift-card currencies, varied stock and activity, an original public placeholder PNG and disabled fictional buyer data. The seed clock is 2026-12-04 UTC. The recent sale ages out of a live 30-day Best Sellers window. Tests add and roll back their own completed purchase to check reseeding after a fixture key has been sold.

### Files and decisions

Added `backend/db/{migrations,queries,seeds,verification}/`, the audit and runtime-grants SQL, `backend/sqlc.yaml`, generated `internal/storage/dbgen/`, the handwritten transaction helper and tagged integration tests. Added database configuration, pool and pool tests, updated the Go server entry point and dependency manifests, and added `frontend/public/images/demo-placeholder.png`. Updated the project and backend READMEs, approved model and API docs, OpenAPI description, decisions, roadmap, engineering and testing rules, and the transcript index. The frontend source, CSS, Oxc tooling, npm lockfile and Compose configuration were preserved.

The four read views are excluded from the application table count. The 64 KiB replay bound and HTTP 200–599 outcome range support completed responses. `pg_trgm` is retained on down migration because database extensions can predate the application. No business rules were changed. The untracked revision 1.5 file remains owner-supplied. Its only concurrent change during this task was a trailing space on the Section 17.6 heading, which was preserved.

### Verification

| Commands | Actual result |
|---|---|
| `docker compose --env-file <temporary-env> -p marketplace-task003 up -d --wait --wait-timeout 90`, `postgres --version`, `goose -version`, `sqlc version` | Disposable PostgreSQL 18.7 reached healthy. Goose 3.26.0 and sqlc 1.31.1 ran. |
| `goose -dir db/migrations validate`, `up`, `status`, `docker restart marketplace-task003-postgres-1`, `goose -dir db/migrations down-to 0`, then `up` | Seven forward migrations applied. The restart retained 25 application tables, 2 orders and 4 key assignments. Down reached 0 application tables, and reapply plus reseeding restored the original counts. |
| `psql -X -v ON_ERROR_STOP=1 -f db/seeds/development.sql` twice, `-f db/verification/seed_replay.sql`, `-f db/audit.sql` | Reseeding added no duplicate rows. The later completed purchase and its SOLD key remained unchanged during replay. The audit passed and test purchase rows were rolled back. |
| `sqlc generate`, `sqlc compile`, `Get-FileHash` | Generation succeeded and a second run matched the generated files byte-for-byte. |
| `go mod tidy -diff`, `gofmt -l cmd internal`, `go vet -tags=integration ./...`, `go test -count=1 ./...`, `go build ./...` | Passed on Windows. The local line check found a maximum of 83 handwritten implementation lines. Migrations, generated files and test fixtures use the documented exceptions. |
| `go test -count=1 -tags=integration ./internal/storage` | Seven PostgreSQL tests passed, including 22 declarative rejection cases and nine deliberately broken audit scenarios. Typed reads, both cross-offer FKs, duplicate assignments, deletion behavior, transaction commit/rollback, DB-side timeout, cancellation and closed-pool behavior passed. |
| `docker run --rm --network marketplace-task003_default -e TEST_DATABASE_URL --mount <read-only-repo> --workdir /workspace/backend golang:1.26-bookworm go test -race -count=1 -tags=integration ./...` | Go 1.26 Linux race run passed, including the PostgreSQL suite. |
| `psql -X -v ON_ERROR_STOP=1 -v runtime_role=task003_runtime -f db/runtime_grants.sql`, SQL privilege probes, and a Go server SIGTERM smoke in the Go 1.26 container | The restricted role read the offer view. Direct key and session reads, product inserts and schema creation were denied by privileges. The DB-enabled Go server shut down via SIGTERM with exit 0, and PostgreSQL reported zero remaining connections for the shutdown probe. |
| `npm ci --strict-peer-deps --no-audit --no-fund` in a temporary frontend copy and `node marketplace-task003-smoke.mjs` with headless Edge | The Go server ran both with the restricted runtime URL and without PostgreSQL configured. Wrong credentials produced a safe startup failure before HTTP listen. The independent Vite server rendered the marketplace shell and served the PNG with no browser API requests. The existing Vite process held the workspace dev lock, so the final run used the isolated copy. |
| Disposable `psql` cascade probe in a rolled-back transaction | Deleting transient products, catalog items and sections removed their associated game details, variant, genres, cover and banner. |
| `psql -X -v ON_ERROR_STOP=1 -f db/verification/explain.sql` | The compact seed favored sequential scans for small relations. The minimum-price lookup used `offers_product_price_idx` and executed in 0.634 ms on the last fixture run. With 5,000 added rows per name table and 10,000 added keys in a rolled-back probe, normal GIN pending-list cleanup yielded bitmap scans for both trigram indexes and an index-only scan on `digital_keys_available_idx`. The three probes took 0.047, 0.038 and 0.018 ms. These are local observations. |
| `npm run lint`, `format:check`, `typecheck`, `check:architecture`, `test`, `build`, OpenAPI 3.1 validation, and `git diff --check` | All passed. Frontend checks covered 34 source/style files and 3 Vitest tests. The production build includes the PNG. OpenAPI still has zero registered paths and the retired application routes are absent. |

The first constraint run found that PostgreSQL 18 reports explicit delete RESTRICT as SQLSTATE `23001`. The assertions were corrected and the suite passed. A PowerShell wildcard in the first formatter invocation was replaced with explicit file enumeration. An initial Docker copy placed SQL in a nested directory; copying the directory contents fixed the fixture and EXPLAIN paths. A malformed temporary environment file caused a failed Goose attempt. Its disposable credential was rotated and is excluded from reviewer artifacts.

### Remaining work and AI history

Later tasks own public APIs, search ranking and query tuning on realistic traffic, sessions and CSRF, cart/checkout rules, and full concurrency, authorization and buyer browser tests. The audit detects violations made by privileged maintenance. Future writers must enforce the same invariants inside their transactions. The isolated `marketplace-task003-postgres-1` container remains running and healthy.

Codex implemented and verified the foundation. The native session export preserves visible prompts and responses for this task with the established GitHub alerts. Raw execution metadata is excluded. No visible conversation text needed redaction. [Task 003 transcript](ai-logs/003_1_database-data-access-foundation.md)

## Task 003.1 — Foundation Refactoring & Architecture Alignment

Completed on 2026-12-07 against the approved [refactoring plan](TASK_003_REFACTORING_PLAN.md) and [static review](TASK_003_CODE_REVIEW.md). The starting tree contained the uncommitted Task 003 implementation and the supplied design and review documents. Baseline `go test ./...` and `sqlc compile` passed. The remediation retained the React shell, Go HTTP surface, PostgreSQL 18, seven logical migrations, 25 tables, ten enums, four views and four homepage types. No marketplace feature or HTTP probe was introduced.

### Architecture and operational decisions

- Moved the transaction executor and integration suites from `backend/internal/storage/` into `backend/internal/platform/database/` alongside the pool. Reconfigured and regenerated its `dbgen/` child and removed the obsolete directory. `backend/db/` still owns migrations, named queries, seed and verification SQL. `backend/cmd/server/` retains explicit startup and shutdown ownership. Future database-backed routes require an initialized pool and real adapters at composition time. Application/domain ports use native types, and transport maps safe DTOs. No speculative repositories or unused router dependencies were added.
- Added `backend/scripts/{dbverify,disposable-postgres}.ps1` and `backend/db/safety/assertion.sql`. The runner creates a fresh loopback-only container, a dedicated non-superuser owner and restricted login, and a throwaway decoy with the same schema. SQL verifies the connected database, its server-side marker, actual owner and session opt-in before writes. Included write fragments also require an active transaction. Tagged tests authorize the connections used for writes. Unapproved Goose down operations fail at the guard. The private guard schema exists only in the verification database. Deliberate upward provisioning is a separate command. Runtime role grants verify the target, owner and login prerequisites and are additive.
- Goose v3.26.0, sqlc v1.31.1 and pgx v5.13.0 remain pinned. No application dependency changed. sqlc uses PostgreSQL, the Goose migrations and domain-named queries, plus `pgx/v5`, `emit_empty_slices`, `omit_unused_structs`, `emit_pointers_for_null_types`, and initialisms `id, url, sku, csrf`. An explicit SQL text cast establishes `variant_key` as nullable text. sqlc correctly inferred text after the cast and still inferred a non-null Go field, so one column override preserves `*string` if emitted. The full-model probe also produced `OrderNumber int64`, `IconURL`, `LogoURL` and `CSRFTokenHash`. The kept package omits unused persistence models, retains `pgtype.UUID` and emits optional reference amounts as `*int64`. No generation output was hand-edited.
- Added `backend/cmd/archcheck/` with standard-library checks for physical line count and prohibited imports in business module roots, domain, application and transport. The 194-line PostgreSQL schema/read suite is a cohesive test exception. Extracted the TypeScript syntax check into `frontend/scripts/ts-architecture-syntax.mjs`, added focused fixtures and wired them into the existing architecture command. It catches literal JSX expressions and alternate import forms. This is a targeted static check. Source UI, CSS, Oxc configuration and npm lockfile stay intact.
- The affected migration files were unreleased in the local checkout. Task 003's documented application was on disposable instances. Kept the same migration groups, edited the original uncommitted definitions, and performed rollback and reapply only on newly provisioned scratch databases. Existing Docker services and volumes were left in place.

### Finding resolution

| Finding ID | Status | Changes | Verification Evidence | Remaining Limitations |
|---|---|---|---|---|
| R01 | RESOLVED | Disposable runner, server identity check, guarded fragments and Goose down migrations | Migrated unmarked database, missing opt-in, wrong marker and unapproved down all refused. Authorized seed/replay passed. | Requires local Docker and PowerShell. Deployment fixture provisioning is separate. |
| R02 | RESOLVED | Valid published fixture, scoped visibility joins and eight actual plan probes | Batched pricing 422.972 → 47.008 ms in native runs. Both schemas passed eligibility tests. | Local timings vary. Selective single-product pricing and seller-offer reads regressed by roughly 1–2 ms. |
| R03 | RESOLVED | Confirmed optional shell pool, documented required constructor and composition rules for DB-backed modes | Go shell and configured runtime started. Wrong credentials failed safely. SIGTERM left zero probe sessions. | Adapter and route construction begins with the first real DB-backed use case. |
| R04 | RESOLVED | SQL text cast and narrow nullable `variant_key` override | PostgreSQL text and NULL behavior verified across the subtype suite. Full-model sqlc probe emits `*string`. | View model is currently omitted as unused. |
| R05 | RESOLVED | Moved the executor and expanded independent-connection tests | Commit visible across connections. Precommit isolation, callback failure, cancellation, deadline, panic propagation, acquisition timeout, resource cleanup and sqlc use passed. | Full checkout concurrency is deferred. |
| R06 | RESOLVED | Updated current roadmap, architecture and setup instructions | Retired paths returned 404 in the runtime smoke. Historical records remain. | PostgreSQL Compose startup check is infrastructure. |
| R07 | RESOLVED | Dedicated non-owner role and targeted additive grants | All six typed reads and nine denial probes for keys/hashes, write operations and schema DDL passed with the real restricted login. | Deployment operators verify effective privileges and hosting constraints. |
| R08 | RESOLVED | Generator initialisms, unused-model omission, nullable pointers and explicit order identity nullability | sqlc 1.31.1 generated byte-identical output. PostgreSQL verified non-null generated identity. The full-model probe emitted `int64`. | pgx-specific types remain within infrastructure. |
| R09 | RESOLVED | One database platform package and one generated child | Go build and suite pass from the consolidated path. Obsolete package removed. | No generic repository layer. |
| R10 | RESOLVED | Added targeted audit and eligibility cases | 13 audit corruption cases plus valid optional DLC details, canonical annual duration, cover checks and inactive/sold-out cases passed. | Future writers still enforce cross-table invariants transactionally. |
| R11 | RESOLVED | Renamed eligible stock query and clarified absent-price behavior | Positive, zero, ineligible and nonexistent reads verified. Missing price produces no row. | Cart-specific unavailable reasons remain future projections. |
| R12 | RESOLVED | Renamed Task 003 transcript and updated links/index | Original file SHA-256 matched after the move. This task has its own numbered alert-formatted transcript. | Native archive contains the pasted file reference. Its original content is included verbatim alongside that message. |
| R13 | RESOLVED | Go import/line gate and focused frontend syntax fixtures | Go checker tests, two Node architecture fixtures, and 34-file frontend architecture scan passed. | Manual review still covers transitive design and dynamic copy. |
| R14 | DEFERRED | Kept existing optional logo/icon fields | No seller logo or platform icon rendering was introduced. | Agree a safe asset URL policy before their first use. |
| R15 | DEFERRED | Retained the PostgreSQL 18 image and current lifecycle constraints | Verified PostgreSQL 18.7 and the existing constraints. | Patch/digest pinning is optional. Terminal SOLD transition, immutable history and checkout concurrency remain feature milestones. |

### Query-plan evidence

The rolled-back fixture used 1,500 published catalog items and 3,000 published variants with covers and applicable details, five sellers (four active), and 15,000 offers (13,334 active). It contained 57,492 AVAILABLE, 40 consistently assigned SOLD and 15,000 INVALID keys, plus 1,336 eligible sold-out offers. The fixture passed the cross-table audit. Statistics and GIN pending lists were refreshed without forcing plans.

| Read | Baseline ms | Final native ms |
|---|---:|---:|
| Visible catalog item | 0.052 | 0.070 |
| Visible product | 12.192 | 1.611 |
| Product name search | 0.963 | 1.032 |
| Catalog item name search | 0.401 | 0.414 |
| Seller offers | 0.203 | 2.011 |
| Available-key lookup | 0.048 | 0.032 |
| Eligible offer stock | 16.592 | 1.026 |
| Minimum purchasable price | 0.211 | 1.166 |
| 24-variant batch with minimum prices | 422.972 | 47.008 |

The batch retained a grouped result of 24 rows. Its estimate moved from one row to 24 and shared buffer hits from 950,683 to 6,790. The offer-index access went from 72,168 loops inside repeated nested joins to 24 product-scoped bitmap lookups. Stock used the available-key index. For this volume PostgreSQL selected sequential scans for the two substring searches. The final Linux race-suite fixture remeasured the batch at 44.107 ms. These are local observations across freshly seeded databases with the same distribution, where fixture UUIDs and host load can vary. `dbverify.ps1` emits the full actual plans for reproduction.

### Verification commands and actual results

- `gofmt -l cmd internal`, `go mod tidy -diff`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...`, `go test ./...` and `go build ./...` passed on Windows.
- `sqlc version`, `sqlc generate`, `sqlc compile` and repeat file-hash comparison passed. A temporary copy with `omit_unused_structs: false` verified full-model types without adding them to the application tree.
- `powershell -NoProfile -ExecutionPolicy Bypass -File backend/scripts/dbverify.ps1 -ConfirmDisposable -Goose <pinned-binary>` passed, as did the same command with `-Race`. The harness ran Goose validate/up/down-to 0/reapply, two seed invocations, audit/replay, protected privilege probes, PostgreSQL plans and 11 tagged Go tests. The Linux runner executed `go test -v -race -count=1 -tags=integration ./...`. Both fresh containers were removed after verification.
- Invocations without `-ConfirmDisposable` and with a malformed deliberate provisioning URL failed before database execution. Tagged tests and SQL confirmed wrong-target refusal. The prior Task 003 formatting error had put fields into one temporary environment-file line. This task builds the verification URL in memory and withholds raw tool failures. No credential from either task is included here.
- `npm run lint`, `format:check`, `typecheck`, `check:architecture`, `test` and `build` passed after fixing initial missing loop braces and moving the Node fixtures out of Vitest discovery. The first SQL plan probe tried to analyze system catalogs and warned for the non-owner role. The final probe analyzes only relevant application tables.
- `npm ci --strict-peer-deps --no-audit --no-fund` in an isolated frontend copy and the temporary `marketplace-task0031-smoke.mjs` passed. Go started with no pool and with the restricted runtime login. Bad credentials stayed out of logs. Vite rendered the shell and PNG without an API request. The retired routes returned 404. The Linux `marketplace-task003-shutdown.sh` probe exited 0 on SIGTERM, and `pg_stat_activity` returned zero matching connections afterward.

Updated the root and backend setup, engineered safety and architecture conventions, roadmap, database docs, verification strategy, decisions and [AI index](ai-logs/README.md). Historical review and report entries remain available. No Git commit was created. Work stops at foundation acceptance. Codex used the native session archive for the conversation and the supplied attachment for the full pasted task. Private execution metadata is excluded. [Task 003.1 transcript](ai-logs/003_2_foundation-refactoring.md)

## Task 003.2 — Engineering Standards & Tooling Consolidation (2026-12-07)

This task consolidates foundation tooling and operating procedures before Task 004. The seven Goose migration files, 25 application tables, 10 enums, four read views, six sqlc queries, public contracts, React shell and CSS tokens retain their approved baseline. The application still starts in HTTP shell mode with `DATABASE_URL` unset.

### Implementation and engineering decisions

- The backend uses one database settings validator for both environment loading and direct pool construction. The existing connection/query defaults, bounds, lazy idle behavior, connection lifetime and shutdown order are explicit. HTTP responses and request logs use owner-local protocol constants.
- `cmd/dbverify` and `internal/tooling/dbverify` compose Goose, Docker, the PostgreSQL image's psql and native Go tests. Flag sets separate the workflows. Child environments carry temporary credentials and inherited connection overrides are filtered or refused. Execution has bounded deadlines and capture limits. Cleanup checks the run label and name using a separate context and removes only its own container and anonymous volume.
- Development enrollment rechecks actual database, login, owner, role privileges and an empty unmarked catalog after a read-only inspection. The marker is identity evidence. The owner role is the privilege boundary. Private PostgreSQL guard functions authorize work in the transaction that runs the fixture. The two seed modes share insert-only SQL and a fixed fixture clock. Seeding and deployment configuration stay separate. Goose Down, performance writes and disposable replay still require the original disposable guard.
- Schema inspection uses a PostgreSQL 18 read-only, repeatable-read catalog snapshot. It compares definitions through fingerprints and compares the effective applied Goose versions. It reports names for missing or changed known objects and withholds unexpected names and definitions. Data, privilege grants, ownership and private guards are outside the comparison. Deployment remediation of retained data requires a tested forward migration and verified backup and restore plan.
- Existing Go architecture checks now parse AST nodes for project-specific direct imports, personal path literals, obvious inline application SQL and recognizable HTTP literals. They report rule IDs and positions and enforce the handwritten 150-line limit. Generated sqlc files are exempt. No handwritten file exception was needed. Indirect imports, dynamic SQL, ambiguous literals and domain semantics still need review.
- Use explicit guarded SQL sources for operations and reusable tests. The approved named queries and generated package remain the application persistence interface. The old PowerShell wrappers were removed after the replacement ran successfully. An extra process framework, Docker SDK, migration engine, generic linter, duplicated seed records and automatic drift repair would add complexity or weaken ownership boundaries. This task introduced no Go or npm dependencies and retained PostgreSQL 18, Goose 3.26.0, sqlc 1.31.1 and pgx 5.13.0.

### Finding resolution

| Finding | Status | Implementation and evidence |
|---|---|---|
| E01 | RESOLVED | Mandatory ownership rules in `AGENTS.md` and `ENGINEERING_STANDARDS.md`. Runtime config, HTTP, test environment names and tooling constants have explicit owners. |
| E02 | RESOLVED | Reviewed handwritten Go, TS, scripts, contracts and SQL. Centralized repeated policy and stable identifiers. Kept local fixtures, native protocol constants and authoritative SQL business values in context. |
| E03 | RESOLVED | Shared validation in `internal/platform/config/database.go`, pool policy in `pool.go`. Default, absent, empty, invalid, boundary and direct-construction tests passed. Real connection success, safe failure and pool close were exercised. |
| E04 | RESOLVED | Validated module roots in `internal/tooling/projectroot`, alternate working-directory tests and explicit CLI `--root`. SQL fixtures use native paths and Docker container mounts use container paths. |
| E05 | RESOLVED | Go workflows replace both wrappers. Native Windows verification covers the full PostgreSQL workflow. Linux container runs the tagged Go race suite and verifies native CLI invocation. |
| E06 | RESOLVED | Separate development and disposable authorization under `db/safety/` and guarded entry points in `db/seeds/`. The suite covers wrong target, login, marker, opt-in and unauthorized included SQL. Restart and reseed preserve a later purchase and its SOLD key. |
| E07 | PARTIALLY RESOLVED | Matching and deliberately divergent PostgreSQL 18 targets verified through the CLI at identical Goose version. A real, pre-existing user database was unavailable as an explicitly authorized inspection target. Its drift status is **BLOCKED**. |
| E08 | RESOLVED | Go AST and line-limit fixtures passed. Frontend FSD, component ownership, token and line checks passed. |
| E09 | RESOLVED | Process fixtures cover isolated argument construction, timeout, cancellation, bounded capture, fake secrets and label-scoped cleanup. PostgreSQL and Go race containers use the same ownership checks. |
| E10 | RESOLVED | Extracted schema introspection to `db/verification/schema_expectations.sql` and reused the audit through validated root resolution. sqlc regeneration was byte-for-byte identical. The nine EXPLAIN diagnostics still include the 24-variant batch. |
| E11 | RESOLVED | Named HTTP headers, values and structured request attributes use the existing safe JSON/error contract. HTTP and router tests passed. The frontend error mapper retains the established registry parity. |
| E12 | RESOLVED | Updated active tooling references, retained prior reports, recorded successful regression runs and exported the indexed native conversation. |

### Files and modules

- `backend/cmd/dbverify/`, `backend/internal/tooling/{dbverify,projectroot}/` and `backend/cmd/archcheck/` contain the CLI, policy checks and focused fixtures. Platform updates are in config, database, HTTP response/logging and server wiring.
- `backend/db/{safety,seeds,verification}/` holds private guards and bootstrap sources, the shared fixture clock, explicit seed entries, schema expectation/fingerprint queries and the protected development restart exercise. Removed `backend/scripts/dbverify.ps1` and `backend/scripts/disposable-postgres.ps1`.
- Updated `AGENTS.md`, the root/backend setup and environment examples, `docs/{ARCHITECTURE,DATABASE,DECISIONS,DOMAIN_DESIGN_ROADMAP,ENGINEERING_STANDARDS,PROJECT_TREE,ROADMAP,TESTING}.md`, and the AI transcript index. Prior task reports and conversations remain in place.

### Verification commands and actual results

- Windows/amd64 Go 1.27.4. `gofmt -l cmd internal` produced no paths. `go mod tidy -diff`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...` and `go build ./...` exited 0.
- `goose -version` reported v3.26.0. `sqlc version` reported 1.31.1. `sqlc generate` and `sqlc compile` exited 0. SHA-256 files in `internal/platform/database/dbgen` were identical before and after generation.
- `go run ./cmd/dbverify verify --confirm-disposable --goose <v3.26.0-executable>` exited 0. PostgreSQL 18.7 and 11 tagged tests from `go test -v -count=1 -tags=integration ./internal/platform/database` verified 25 tables, 10 enums, four views, seven migration groups and `pg_trgm`, constraint and allocation failures, all six typed reads using the restricted role, write/secret denial, independent transaction visibility, pool closure, seed/audit/replay and Goose rollback/reapply. The same command with `--race` exited 0 and ran `go test -v -count=1 -tags=integration -race ./...` in Linux/amd64 Go 1.26.11. Native Linux `go run ./cmd/dbverify verify --help` also exited 0.
- Both suites proved matching read-only manifests with 572 fingerprints and detected an added column with unchanged applied Goose versions. Both verified that the migrated unmarked development decoy refused enrollment and seeding and that restart plus reseed preserved the later synthetic purchase and SOLD key. All run-owned Docker containers and anonymous volumes were cleaned up.
- A temporary native smoke harness built `./cmd/dbverify` and `./cmd/server`, and used `docker compose -p <unique-scratch-project> up -d --wait` and `docker compose -p <unique-scratch-project> restart postgres`. The fresh PostgreSQL Compose instance became healthy and retained two historical orders and 17 keys. The harness executed `dbverify enroll-development --confirm-development --database marketplace_dev_local`, `dbverify migrate-up --goose <v3.26.0-executable>`, two `dbverify seed-development --confirm-development` calls, and `dbverify schema-check --goose <v3.26.0-executable>`. The positive calls exited 0. Schema inspection returned 1 for the deliberate scratch-only drift, which remained present after inspection. Wrong enrollment identity and unmarked seeding returned 1.
- The smoke harness started the Windows Go shell and a separate backend with the restricted runtime login. Both returned 404 for the retired endpoints. Incorrect credentials returned 1 before HTTP startup and stayed out of logs. The Linux backend using the restricted login exited 0 after `docker stop --time 12 <owned-server>` sent SIGTERM. A fake Goose returning 42 on `validate` proved that the connection URL stayed out of diagnostics and the CLI removed its run-owned resources.
- Node 24.23.0/npm 11.21.3. `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run check:architecture`, `npm run test` and `npm run build` exited 0. Two Node architecture fixtures and three Vitest tests passed. An isolated frontend copy passed `npm ci --strict-peer-deps --no-audit --no-fund`. Vite served the root HTML and demo PNG with HTTP 200 without a Go server listening for that probe. An initial direct startup encountered the active Vite process in the working checkout. The isolated copy allowed the test to continue without disturbing it.
- Earlier iterations exposed libpq percent-decoding of connection options and Docker's reassignment of a random host port after restart. A URI round-trip unit test now protects the encoding and the restart probe discovers its effective host port again. A tight subprocess test deadline was widened for normal child startup while the dedicated cancellation and timeout cases retain short deadlines. The final regression runs passed. `git diff --check` exited 0.

### Query-plan observations

| Diagnostic | Native Windows-run verification (ms) | Linux race verification (ms) |
|---|---:|---:|
| Visible catalog item | 0.071 | 0.049 |
| Visible product | 2.074 | 1.004 |
| Product name search | 1.925 | 1.568 |
| Catalog item name search | 0.709 | 0.748 |
| Seller offers | 4.175 | 1.865 |
| Available-key lookup | 0.062 | 0.041 |
| Eligible offer stock | 1.985 | 0.981 |
| Minimum purchasable price | 2.101 | 1.030 |
| 24-variant pricing batch | 75.069 | 44.400 |

The batch ran with 6,516 and 6,845 shared buffer hits. The available-key partial index was selected and both substring scans were sequential on this fixture. The two trigram indexes remain present. These are local observations from unchanged SQL and varying host load. The Task 003.1 single-product tradeoff still applies. The batch is a diagnostic rather than a production catalog query.


### Outstanding work

R14 remains deferred until the first seller logo or platform icon is rendered. R15 remains deferred. PostgreSQL still follows the 18 patch line and immutable history, terminal SOLD transitions and checkout concurrency enforcement belong to the checkout milestone. Remote TLS configuration is validated in unit tests. No remote or macOS integration target was available for this task. There is no Task 004 implementation in this change.

Codex implemented and verified the remediation and exported the available user and assistant messages verbatim from the native session archive. The transcript excludes private tool and system metadata. No secret redactions were required. No Git commit was created. [Task 003.2 native transcript](ai-logs/003_3_engineering-standards-tooling.md)

Branch `DEV` has 24 modified tracked files and 77 untracked files, including earlier foundation work. No changes are staged.

## Task 004 — Frontend UI Foundation (2026-12-07)

### Scope and implementation

Pixel Relay has an independent marketplace shell with a responsive header, main landmark and compact educational-demo footer. The home route introduces the shell and shows catalog availability. Its wildcard route shares the same layout, sets a localized page title and offers a keyboard-accessible return link. The primary navigation and footer link point to the available marketplace route. Search, account and cart are native disabled controls with an accessible availability description. The shell performs no marketplace API operations.

### Architecture and design decisions

- `main.tsx` loads the existing cascade layers before component CSS, then mounts the application in StrictMode. `App` composes the existing TanStack Query client, i18next instance and BrowserRouter. `AppRoutes` owns the paths. `MarketplaceLayout` composes the two widgets with a router outlet and a skip link. It focuses main after a pathname change to support keyboard navigation.
- `pages/marketplace` and `pages/not-found` own route content and localized document titles. Header and footer widgets receive the home path as an explicit prop. `shared/ui` provides Container, Button, IconButton and Input through its public API. The controls retain native semantics, labelled inputs, linked validation messages, visible focus, disabled state and busy state. Named props live in co-located type files.
- The observed proportions supplied the 1240px outer shell, 1200px inner area, 147px desktop header region and 55px search field. The narrower layouts, the introductory panel, the original Pixel Relay branding and CSS controller artwork are project decisions. The favicon was rasterized from the same original mark. All artwork uses the existing palette and the font continues to fall back to Arial.
- Native controls and links make a widget framework unnecessary. The unavailable feature controls use real disabled states, avoiding dummy routes or simulated search/account/cart state. Auth and checkout will compose compact headers and search access when their first applicable routes exist.
- No project dependencies were added. Vitest and the existing architecture checker cover persistent tests. The browser acceptance probe reused the workstation's isolated Playwright 1.65.2 installation. Its test fixture and zoom extension ran only in a temporary copy and browser profile.

### Changed files and evidence

- `frontend/src/app/`, `frontend/src/main.tsx` and `frontend/index.html` contain the route composition, provider wiring, stylesheet entry point and favicon reference.
- `frontend/src/{pages,widgets,shared/ui}/`, the typed English locale resources, and `frontend/public/favicon.png` implement the shell, primitives and artwork. Vitest files cover control semantics and both route outcomes. CSS lives in co-located modules in the established components layer. The design system tokens, API contract, package manifests, backend and database files retain their accepted baseline.
- Updated the project and frontend README, architecture, design system, testing, roadmap, project tree and AI index. Added four original browser captures. [Task 004 screenshots](screenshots/task-004/README.md)

### Executed verification

| Command or probe | Actual result |
|---|---|
| `npm run format`, `npm run format:check`, `npm run lint`, `npm run typecheck` | All exited 0 on Node 24.23.0 and npm 11.21.3. |
| `npm run check:architecture` | Two syntax fixtures passed and 70 source files met FSD, component ownership, token and line-limit checks. No new line-limit exceptions. |
| `npm run test` | Three Vitest files and nine tests passed. Six tests cover the added primitive and routing behavior. |
| `npm run build` | Exited 0. Vite built 265 modules. Output was approximately 404.20 kB JavaScript and 16.45 kB CSS before gzip. |
| `npm ci --strict-peer-deps --no-audit --no-fund` and `node node_modules/vite/bin/vite.js --port <ephemeral-port> --strictPort` | A fresh temporary frontend copy installed and started independently. Chromium 159.0.8154.6 verified the four captures, plus widths 320, 351, 352, 353, 600, 735, 736, 737, 800, 863, 864, 865, 1024, 1239, 1240 and 1241px. No horizontal page overflow. The desktop measurements matched the design target. Mobile control bounds were at least 44px in both dimensions. |
| Chromium keyboard, primitive, contrast and network probes | Verified landmarks, heading hierarchy, accessible names, disabled state, tab order, skip-link focus, the wildcard route and return navigation. Checked input error associations, default button behavior, busy/disabled states and reduced-motion behavior in a temporary fixture. Sampled shell text contrast ranged from 9.62:1 to 17.37:1. Native tab zoom at 200% reflowed the 1440px viewport to 720 CSS px without horizontal overflow. Observed zero API, fetch, XHR or off-origin requests and zero browser warnings, console errors or page errors. |
| `go test ./...`, `go build ./...`, `git diff --check` | All exited 0. A path-scoped Git diff confirmed the approved CSS foundation, architecture checker, dependency manifests, backend, Compose and contracts were preserved. |

The browser setup initially resolved the Windows temporary directory through a short-path alias and Vite returned 404 for its client module. Using the canonical path fixed the probe. Visual review also found clipped tablet artwork and Chromium exposed a missing favicon. The final captures fit the artwork within the panel and include the original favicon asset.

### Limitations and AI-assisted implementation

Browser evidence is from Chromium. Manual screen-reader testing and additional browser engines are still pending. The current shell has one active marketplace destination. Catalog and homepage data, search, authentication and checkout route layouts follow their planned milestones after UI foundation review.

Codex implemented the shell and ran the recorded checks. The native session export contains the available user and assistant messages in chronological order. System messages and private execution metadata are outside that export. No security redactions were required. [Task 004 transcript](ai-logs/004_1_frontend-ui-foundation.md)

## Task 004 follow-up — Minor UI Polish (2026-12-07)

The base rules in `Button.module.css` and `Input.module.css` now use the existing `--radius-md` token. IconButton composes Button, and the header search uses Input, so both inherit rounding through the same shared rules. The design system documents rounded interactive controls and labels square primary buttons as an observation from the reference. The existing dimensions, focus behavior, colors and responsive layout were preserved. No dependencies were introduced.

`npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run check:architecture`, `npm run test`, and `npm run build` exited 0. Vitest passed nine tests. The isolated Chromium probe confirmed the token on all four corners for primary, secondary, hover, focus, disabled, busy and invalid controls. Search and icon controls inherited it across the four reference viewport widths. The browser probe also verified the existing viewport dimensions and keyboard behavior.

Codex implemented the two shared declarations and verified the polish. The available exchange was exported from the native archive without secret redactions. [Minor UI polish transcript](ai-logs/004_2_minor-ui-polish.md)

## Task 005 — Catalog & Homepage Vertical Slice (2026-12-07)

### Scope and design

- PostgreSQL supplies `GET /api/v1/products` and `GET /api/v1/homepage`. Catalog returns a bounded page in creation-time and product-ID descending order, using one lookahead row for `hasNext`. Its shared ProductSummary includes UUID and slug identities, displayed artwork and reference names, EUR minor-unit amounts, optional comparable reference and integer display discount, and explicit unavailable/null-price semantics.
- The Homepage application service reads and validates ordered, active database section configuration and selects a provider by type. Banners use half-open publication windows and safe local raster/internal paths. Best Sellers counts completed-order units in a rolling 30-day window, breaking ties by product ID. Deals applies the exact 10% integer threshold and sorts by the unrounded ratio. New Arrivals orders available variants by insertion time and ID. Providers apply the configured item limit. Failed providers return an explicit unavailable section and a safe structured log. Configuration failures and an unconfigured HTTP shell return a localized public 503.
- The composition root supplies concrete sqlc adapters through narrow interfaces. Separate transport DTOs exclude generated persistence models and sensitive fields. Migration 008 adds read projections and a search-path-pinned aggregate routine for sales totals. It preserves all 25 application tables, 10 enums and migrations 001–007. Its price aggregate is computed once per statement. Existing offer point reads still use the same activity, catalog visibility and stock rules. Grants add the relevant banner/configuration columns and aggregate execution, with direct buyer/order/payment/key access denied.
- React uses one TanStack Query aggregate request with 60 seconds of freshness. The catalog query key comes from normalized URL paging. Catalog and homepage share validated ProductSummary, ProductCard and ProductGrid in `entities/product`. The maintained layout handles navigation and focus. Localized UI handles loading, retry, empty and unavailable states. Server copy remains data. The existing stylesheet, shell, dependencies, Oxc and interactive control rounding were reused.
- An N+1 price loop, stored stock/discount fields, provider-specific public endpoints and separate runtime access to raw purchases were rejected. A measured SQL aggregate resolved repeated pricing work without adding indexes. No npm or Go dependencies were added.

### Changed files and fixture

- Backend modules are under `backend/internal/modules/{catalog,homepage}`, with wiring in `backend/cmd/server/marketplace.go`. SQL lives in migration 008, `db/queries/{product_summaries,homepage}.sql` and `db/runtime_grants.sql`. sqlc 1.31.1 generated the new Go reads. Column overrides preserve nullability through the SQL view.
- Frontend additions are in `pages/catalog`, `widgets/homepage-sections`, `entities/product`, shared request/artwork UI and typed locale resources. The homepage route now replaces its temporary introduction with actual sections. The shared OpenAPI and error-code files, setup and engineering documents were updated.
- Insert-only seed changes add 13 fictional variants, 12 offers and 12 synthetic keys. A fresh fixture contains 20 visible variants, 29 keys and the existing two purchased orders. Reseeding does not overwrite existing banner or cover rows. No new historical purchases were inserted. The fixture clock remains 2026-12-04 UTC. At verification the real server clock returned two Best Sellers. That section can become empty when the orders age out.
- The built-in imagegen tool created the cover and hero asset. The selected raster was encoded as WebP and saved at `frontend/public/images/neon-harbor.webp`. Other fixtures may use the approved local placeholder. [Artwork](../frontend/public/images/neon-harbor.webp) [Browser captures](screenshots/task-005/README.md)

Image generation prompt used:

> Use case: stylized-concept. Asset type: original game marketplace banner and fictional Neon Harbor cover artwork. A cinematic wide concept painting of an imagined luminous coastal harbor at blue hour, with a turquoise beacon, pink neon reflections, a small vessel, and dramatic purple rock formations and painted clouds. High-quality game concept art with distinct shapes and cinematic atmosphere, wide framing, principal detail on the right, dark plum negative space on the left for separately rendered HTML copy. No text, lettering, branding, watermark or reference to any existing game.

### Executed checks

- In `backend/`, `sqlc version` printed 1.31.1. `sqlc generate` and `sqlc compile` passed. A second generation produced identical file hashes. `gofmt -l cmd internal` produced no paths. `go mod tidy -diff`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...` and `go build ./...` exited 0 on Windows Go 1.27.4. The architecture checker reports its expected generated file exception.
- Ran `go run ./cmd/dbverify verify --confirm-disposable --goose <v3.26.0-executable>` and the same command with `--race`. Both exited 0 with PostgreSQL 18.7 and the full Linux tagged race suite. Confirmed protected rollback and reapplication, 25 tables, 10 enums, seven views, restricted-role reads and refusal probes, catalog pagination and null prices, section configuration, banner window boundaries, best-seller quantity/tie handling, exact deal threshold and new-arrival ordering. Disposable fixtures, development restart and seed replay passed. Existing database instances were left intact.
- In `frontend/`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run check:architecture`, `npm run test` and `npm run build` exited 0 on Node 24.23.0. Two architecture fixtures and 17 Vitest tests passed. The frontend architecture scan checked 97 files. `git diff --check` exited 0.
- The temporary browser harness used a unique `docker compose -p <scratch-project> up -d --wait`, the existing `dbverify enroll-development`, `migrate-up`, two `seed-development` runs and `psql -f db/runtime_grants.sql`. It ran `npm ci --strict-peer-deps --no-audit --no-fund`, built the app and served it with Vite preview pointed through `API_PROXY_TARGET` at the Go server using the restricted login.
- Chromium checked 390, 768, 1440 and 1920px and five intermediate widths. It matched the displayed banner and product to backend data, observed one homepage request per fresh load and one request per catalog page (12 then 8 cards), and confirmed unavailable prices, empty page, keyboard catalog navigation, loading and deliberate retry. The main viewport runs reported no browser errors, artwork failures or whole-page overflow. A live permissions probe on the disposable Compose database produced an explicit unavailable Best Sellers section while Deals remained ready. Invalid configuration and the independently started HTTP shell returned safe 503s. Scratch resources were removed after verification.

### Query-plan evidence

Ran `EXPLAIN (ANALYZE, BUFFERS)` as the restricted role on the six exact sqlc-emitted statements using the existing disposable fixture. The database included 3,000 performance variants, 15,024 offers and 72,561 digital keys. Controlled test window 2026-11-04 through 2026-12-04 UTC. Catalog tested 13 rows including lookahead. Product collections requested 12 rows.

| Statement | Elapsed ms | Shared buffer hits (where recorded at the root) |
|---|---:|---:|
| Product page | 68.781 | 56,568 |
| Best Sellers | 56.269 | 56,423 |
| Deals | 73.046 | 55,763 |
| New Arrivals | 58.841 | 55,978 |
| Active section configuration | 0.088 | 7 |
| Published banners | 0.073 | 2 |

The first Deals plan took 4,229.778 ms. Moving activity and stock eligibility into shared SQL sources and materializing the grouped price relation once eliminated repeated rescans. Catalog and homepage issue one SQL statement per collection. A four-section homepage uses one configuration query and up to four provider queries, including when a collection is empty. The readings are local and fixture-specific. Offset pagination can move items across requests when the catalog changes.

### Limitations and AI-assisted work

Search, filtering, sorting, product-detail links, checkout and identity remain future tasks. Product-detail banner targets may be stored safely and stay inactive in the UI until those routes exist. Some fixture covers intentionally use the local placeholder. Testing did not migrate or reseed a pre-existing user database. Codex implemented the slice, used imagegen for the original game artwork and exported the available native assistant and user messages plus the supplied attachment verbatim. Private tool and system metadata are excluded. No credentials were recorded or redacted. [Task 005 transcript](ai-logs/005_1_catalog-homepage.md)

## Task 005 follow-up — Final Review Corrections (2026-12-07)

### Scope and implementation

- Catalog and Homepage requests inherit client cancellation and have a four-second server budget. The Catalog read and each Homepage configuration or provider read also honor `DATABASE_QUERY_TIMEOUT` (three seconds by default). These contexts govern both pgx pool acquisition and query execution. This leaves time to respond within the frontend's five-second Axios timeout and the HTTP server's 15-second write timeout. The Homepage service retains completed sections, marks failed or expired sections unavailable, and stops dispatching work after the overall deadline. A configuration read failure returns the existing safe 503. Sequential providers and the existing composition root remain in use.
- Forward migration 009 removes the two-date `marketplace_completed_units` signature introduced by migration 008. The restricted runtime can execute the zero-argument, search-path-pinned function after an explicit grant. The function uses PostgreSQL's statement clock and includes completed purchases in the half-open UTC window `[now − 30 days, now)`. It returns only product IDs and aggregate quantities for visible, currently purchasable products. The explicit-clock `SECURITY INVOKER` helper supports deterministic owner-side tests. The grant script gives the runtime no direct execution of the helper or access to purchase rows. The migration changes no application table or index.
- The frontend now validates both money amounts against the inclusive OpenAPI maximum of 1,000,000,000 minor units, validates UUID identities, and rejects Homepage responses exceeding 48 sections or 48 items per section. The catalog query and response parser use the same paging bounds. Product protocol values and currency/discount constants live in the product model. Homepage types, statuses and title keys live in the widget module. The backend shares its discount scaling factor with the parameterized Deals query.
- A global middleware deadline would affect other routes. Parallel providers would change pool contention and failure behavior. A date-taking runtime overload would give the runtime unnecessary historical access. These approaches were excluded. Existing Go, npm and tooling versions, API contracts, visual tokens and SQL pricing strategy were retained. No dependencies were introduced.

### Changed files and operations

- `backend/cmd/server` owns request deadline wiring and tests. The Catalog transport, catalog domain and sqlc adapter, and Homepage application service handle cancellation, partial failure and owned constants. `backend/db/migrations/009_restrict_completed_sales.sql`, `backend/db/runtime_grants.sql`, `backend/db/queries/product_summaries.sql` and the regenerated `backend/internal/platform/database/dbgen/product_summaries.sql.go` implement the revised read permissions and queries. PostgreSQL integration tests cover the fingerprint, existing permissions, ranking and pool acquisition.
- Frontend changes are scoped to `src/entities/product`, `src/pages/catalog`, `src/widgets/homepage-sections` and `src/shared/api`. Setup, timeout and migration details are documented in the root and backend READMEs and `docs/API.md` and `docs/DATABASE.md`.
- For an existing environment, run `go run ./cmd/dbverify migrate-up` from `backend/` with the authorized migration connection and pinned Goose 3.26.0. Then reapply `db/runtime_grants.sql` as the owner using the existing scoped runtime grant procedure before deploying the rebuilt server. Migration 009 removes the old execution grant with the old function. The new function has no runtime access until it is explicitly granted. Applied migration files were preserved and no existing user database was migrated or reseeded during this review.

### Executed verification

- Backend, from `backend/` on Windows Go 1.27.4: `sqlc generate` and `sqlc compile` (1.31.1), `gofmt -l cmd internal`, `go mod tidy -diff`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...`, and `go build ./...` passed. Tests exercised deadline inheritance, caller cancellation and partial results when individual providers time out or the parent request expires.
- `go run ./cmd/dbverify verify --confirm-disposable --goose <v3.26.0-executable>` and the same command with `--race` both passed on disposable PostgreSQL 18.7. The checks covered a saturated one-connection pool, cancellation during acquisition, `PUBLIC` and runtime execute privileges, rejection of direct history and purchase access, both sales window boundaries, unpublished and unavailable product exclusion, rollback and reapplication, integrity auditing, persistence and safe reseeding.
- A separate disposable Compose probe applied migrations with `goose -env=none -dir db/migrations up-to 8`, granted the old signature to its restricted role, then used `dbverify migrate-up` to apply 009. Catalog inspection confirmed the old signature disappeared and the role could call the new entry point only after `psql -f db/runtime_grants.sql`. The named role was also used for `EXPLAIN (ANALYZE, BUFFERS)` on the exact sqlc-emitted statements. The fixture contained 3,000 performance variants, 15,024 offers and 72,561 digital keys. Local execution times were 65.934 ms for Catalog, 79.826 ms for Best Sellers, 58.529 ms for Deals, 52.928 ms for New Arrivals, 0.090 ms for section configuration and 0.064 ms for banners. These measurements describe the disposable fixture.
- Frontend, from `frontend/`: `npm run format`, `npm run format:check`, `npm run lint`, `npm run typecheck`, `npm run check:architecture`, `npm run test`, and `npm run build` passed. Vitest passed 20 tests across six files. Architecture checked two fixtures and 99 source files. Negative tests covered excessive money, section and item counts, malformed UUIDs and invalid paging.
- A live Chromium probe used Vite proxying to the Go server with restricted-role PostgreSQL. At 390, 768, 1440 and 1920px and intermediate widths it confirmed available and empty states, one homepage request per load and one catalog request per page, and no console errors. Revoking the sales function in the disposable database made Best Sellers unavailable while the other sections rendered. Invalid configuration returned a safe 503. Scratch resources were removed. `git -c core.safecrlf=false diff --check` passed.

### Limitations and AI-assisted work

A series of slow providers can use up the overall budget. Remaining sections then return unavailable without starting more database work. The original seed sales still age out of the live 30-day window. Timing checks use deterministic owner-side fixtures and measurements are local. Applying migration 009 and reapplying grants in existing environments remains an operator step. Codex implemented and verified the review corrections and exported available native user and assistant messages with the requested GitHub alerts. Internal tool metadata is excluded and no secret redactions were required. [Final review transcript](ai-logs/005_2_final-review-corrections.md)
