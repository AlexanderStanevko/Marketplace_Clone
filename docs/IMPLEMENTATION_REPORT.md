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

Codex reviewed the repository baseline, implemented the foundation, diagnosed verification failures and ran the checks above. The available Task 001 user prompts, reboot continuation and assistant responses come from the native saved session. No conversation text required redaction in the reviewed export. Earlier planning is referenced in the original documents, but its source conversation was unavailable in the accessible project session archives. Use the manual export instructions to append the original session if it is available in its originating client. [Task 001 transcript](ai-logs/001-project-foundation.md) · [AI history instructions](ai-logs/README.md)
