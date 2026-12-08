# Architecture

## Chosen baseline (proposed)

React + TypeScript + Vite; React Router; TanStack Query for server data; native CSS Modules + custom properties; Oxlint and Oxfmt; i18next/react-i18next with English as default and fallback. Go modular monolith using standard `net/http` unless a router is justified, PostgreSQL, pgx and sqlc, SQL migrations. REST JSON `/api/v1`. Docker Compose for local PostgreSQL and optional full stack. Local quality gates first; GitHub Actions and workflow files are explicitly deferred. Axios is the proposed typed HTTP client; independent npm and Go dependency management. Pin compatible tool versions during scaffolding; do not guess latest versions.

```mermaid
flowchart LR
  B[Browser / React SPA] -->|same-origin JSON| A[Go HTTP API]
  A --> H[Homepage providers]
  A --> C[Catalog / Search / Offers]
  A --> S[Auth / Cart]
  A --> O[Checkout / Orders]
  H --> D[(PostgreSQL)]
  C --> D
  S --> D
  O --> D
```

Prefer same-origin deployment: build SPA into static assets served by Go (or a same-origin reverse proxy); API under `/api/v1`, SPA fallback only for frontend paths. Vite dev proxy `/api` to local Go. This avoids cross-site cookie and CORS complexity. One public web service and one persistent PostgreSQL instance; free-tier availability/quotas and extension support must be verified during Day 1. Do not use an ephemeral disk database in the deployed app. No microservices: separate logical homepage providers are sufficient under our interpretation of the assignment; document this explicitly.

## Repository structure

```text
frontend/                 # independent Vite project, package.json + lockfile
  src/
    app/                  # providers, routes and MarketplaceLayout
    pages/                # marketplace, catalog, product detail and not-found routes
    widgets/              # header, footer and homepage sections
    entities/             # product summaries, cards and grids
    shared/               # UI, styles, API transport, configuration and localization
backend/                  # independent Go module, go.mod + go.sum
  cmd/server/             # composition root and process lifecycle
  cmd/archcheck/          # local Go dependency and line checks
  internal/
    modules/              # auth, catalog, homepage, cart, checkout, orders
    platform/             # configuration, HTTP helpers and logging
      database/           # pool, transaction executor and integration tests
        dbgen/            # generated sqlc models and queries
  db/                     # migrations, named SQL queries, guarded seeds and verification
  cmd/dbverify/           # explicit database operator and verification workflows
  internal/tooling/       # tooling-only path resolution and orchestration
  tests/                  # cross-module integration tests
contracts/                # shared HTTP and public error contracts, not shared runtime code
compose.yaml              # local orchestration only
.gitignore
frontend/README.md
backend/README.md
docs/
AGENTS.md
README.md
```

Each app can install dependencies, run checks, start and build independently. No root npm workspace, orchestration framework or GitHub workflows at this stage. Same-origin deployment is a packaging/routing decision, not a source-code dependency; a deployment build may bundle the independently built SPA or use a reverse proxy.

## Frontend boundaries

FSD direction: app → pages → widgets → features → entities → shared; imports may skip lower layers, but never point upward. Slices expose explicit public APIs (`index.ts`); no external deep imports or same-layer slice imports by default. App and Shared organize technical segments rather than business slices. Keep types, constants, mappers, hooks and helpers in the owning slice; only genuinely cross-domain contracts belong in Shared. `@/` resolves to `frontend/src`; use relative imports within the same slice/module and public alias imports across boundaries. All component props and other named types are declared in dedicated type/model files, never in component implementations. Allow a documented entity cross-reference when unavoidable rather than introducing a cycle. Keep one-use UI local until a real reuse or independent responsibility emerges.

### Marketplace shell

`main.tsx` imports the design system once and mounts the app in StrictMode. App composes the existing QueryClient, i18next instance and BrowserRouter. `AppRoutes` owns the paths. `MarketplaceLayout` wraps the marketplace routes in a single header, focusable main landmark and footer. New paths open at the top and the main landmark can receive focus without scrolling. Same-path query updates leave scroll and focus to the current controls. Back and Forward retain native scroll restoration, and the native skip link remains available. Header and footer widgets receive the home destination from the layout. Page and widget imports use public slice entries.

`shared/ui` provides Container, Button, IconButton and Input. Home and catalog consume database-backed reads and render localized request states. The MarketplaceHeader composes global product search, the cart link with its unit count, and an account control with a session-aware link to My orders. AuthLayout and the protected CheckoutLayout provide compact navigation to the marketplace and the searchable catalog.

## Frontend cross-cutting infrastructure

- Oxc-only JS/TS linting and formatting: Oxlint + Oxfmt (including import sorting); strict TypeScript remains a separate check. No standalone Prettier, ESLint or EditorConfig. Go retains gofmt/go vet. CSS formatting is not CSS linting; enforce token conventions separately without adding Stylelint at this stage.
- Centralized `shared/i18n/` with English namespaces, typed translation keys and one initialization; no literal UI copy in components. Backend-provided product, seller and homepage content remains data, not translation resources. Use Intl for price/date formatting with the active locale and currency from the contract.
- Shared public API error catalog (`contracts/error-codes.json`) defines implemented public codes and their HTTP mapping. Backend maps internal errors to safe public messages and frontend maps codes to typed i18n keys with a generic fallback. Keep technical diagnostics out of public responses.
- Centralize runtime config and shared constants by responsibility; slice-specific constants remain in named owning config/constants files. No duplicated endpoints, route paths, error codes, query keys, limits or user-facing strings in components.
- One QueryClient for the app, stable normalized query keys, shared query options, freshness/refetch policies per resource and cancellation. Avoid parallel manual effect-fetches, duplicated observers with differing keys, and unnecessary broad invalidation. Do not store query data again in local state. Keep user-specific cache scoped to identity and clear it on sign-out/account switch.
- Keep StrictMode; optimize state placement, context subscriptions and component composition before memoization. Use memo/useMemo/useCallback only for a documented expensive calculation or referential stability need; profile relevant flows and inspect network traffic. Do not treat legitimate retries/refetches or development-only StrictMode behavior as production duplicate requests.

## Backend boundaries

Use one Go module with domain-oriented packages. Inside each substantial module separate transport (handlers and DTOs), application (services/use cases and consumer-owned ports), domain (models, typed statuses and invariants), and infrastructure (PostgreSQL adapters). Small modules may keep these responsibilities in separate files within one package rather than manufacturing empty layers. Domain does not import HTTP, SQL or infrastructure. Transport calls application; infrastructure implements application ports and maps generated SQL rows to domain models. `cmd/server` constructs and injects dependencies explicitly. Shared transaction implementation supports checkout across modules without internal HTTP or independent nested transactions. Keep generated sqlc output separate and never hand-edit it.

Domain, application and transport packages use native Go types. Only infrastructure adapters and composition code depend on `dbgen`, pgx and the concrete pool or transaction executor. Transport maps safe application models into HTTP DTOs. Keep credential hashes, key values and replay storage outside those DTOs. The shell keeps PostgreSQL optional. When wiring a database-backed mode, the composition root must require a viable pool and register routes only after building their dependencies. Adapters must reject a missing executor at construction. The current shell router receives only what it uses.

Use Repository for persistence boundaries, Strategy for homepage providers and the simulated payment behavior where meaningful, explicit constructor functions for dependency wiring, and idiomatic `(value, error)` plus typed/sentinel errors rather than a C#-style generic Result wrapper. Map errors to HTTP at the transport boundary. No blanket interface-per-struct rule, global singleton services or generic CRUD repository. See [engineering standards](ENGINEERING_STANDARDS.md) for code review and file-size policy.


## Homepage and search

The homepage application service reads and validates enabled configuration in database order and dispatches four provider methods by section type. It keeps successful sections when another provider fails. Go transport maps application read models to the public DTOs. sqlc adapters share catalog eligibility and pricing across homepage and catalog. The frontend fetches one aggregate homepage response per fresh load and shares ProductCard between all collections and catalog results. BannerProvider filters publication windows, BestSellersProvider ranks quantity from the previous 30 days of completed orders, DealsProvider uses discounts of at least 10% and NewArrivalsProvider orders by variant creation time. Product providers share pricing and eligibility. Empty results and provider failures have distinct outcomes.

The Catalog transports validate bounded query strings and pass typed criteria to the application. Catalog and suggestions call the same sqlc read and take the strongest match across both names. The database supplies public filter references through a separate bounded read. Catalog commits filters, sort and pagination to a canonical URL. Checkbox and radio edits merge against the latest criteria, then reset pagination in the same navigation. Price text is the only filter draft and expires on navigation. Option search and disclosure stay local. The catalog query and the global search combobox continue to cancel obsolete requests on key changes. The Catalog application keeps the existing lookahead result envelope and bounded request context.

## Product details

The Catalog detail handler validates the slug and delegates to a read adapter through a single consumer-owned interface. The adapter maps generated sqlc results into Catalog read models using a PostgreSQL repeatable-read, read-only snapshot. The shared ProductSummary mapper and eligibility projections supply the minimum price. The existing offer read supplies the bounded seller comparison. The handler emits safe transport DTOs.

The Product entity owns the canonical product path. ProductCard, the active suggestion and published sibling links all use that path. The detail page uses one slug-keyed query for the whole response. Selection is local by offer ID and resets on variant navigation. An invalidated explicit choice requires a new selection. The URL and browser history continue to own committed catalog criteria.

## Authentication

The Identity module implements registration, sign-in, sign-out and session recovery. PostgreSQL keeps SHA-256 token and CSRF digests and a seven-day expiry. Password hashes use the maintained Go Argon2id implementation. Session cookies are HttpOnly and SameSite=Lax, with a Secure production cookie and separate loopback development cookie. The HTTP boundary validates the exact configured Origin. Reusable session and CSRF middleware derives the buyer from the validated cookie.

The frontend composes the login and registration pages under AuthLayout. The header, auth pages and checkout guard observe one `auth/me` query with 30-second freshness and ten-minute inactive retention. An HTTP 401 with `AUTHENTICATION_REQUIRED` is cached as a successful signed-out result. Mount, focus and reconnect revalidate stale data. Auth mutations cancel obsolete session reads, write their result to the query cache, and clear account-scoped query data under the `account` key prefix when identity changes. A successful mutation sends an uncredentialed same-origin BroadcastChannel notification. Other tabs cancel obsolete reads and revalidate their active session from the server to recover identity and CSRF together. Where BroadcastChannel is unavailable, tabs reconcile on stale-aware revalidation or reload.

## Cart / checkout

The Cart module owns pricing and quantity decisions for guest preview and the authenticated persistent cart. It uses the catalog's offer eligibility projection and computes a subtotal from purchasable lines. Account add and merge use the shared scoped replay table. The frontend cart feature owns guest storage and account queries. Guest data contains offer IDs and quantities only. A separate bounded pending record holds an account identifier, retry key and canonical intent. Web Locks serialize changes across same-origin tabs, and a credential-free notification revalidates active account cart observers. Auth identity and CSRF remain server-derived. The app preserves unresolved snapshots across reload and checks account identity before retrying.

The cart feature composes a quick-add button into the product grid's artwork slot. The product entity owns the card layout and navigation, while homepage and catalog compose the shoppable grid through the feature's public API. The button uses the summary's displayed offer ID and the existing cart mutation. It needs no per-card session or product-detail query.

The backend Checkout module owns quote verification and purchase orchestration. Its PostgreSQL adapter shares the transaction and durable replay infrastructure with cart. Order history, detail and key reads use separate owner-scoped database functions. The transaction holds exact offer and key locks through allocation and commit. [Database decisions](DATABASE.md#task-010-checkout-and-orders)

The frontend CheckoutLayout protects checkout, purchase confirmation and order routes. Before quoting, checkout waits for cart reconciliation and refreshes the current cart and newest orders. The displayed quote and payment selection stay local. The confirmation retry identity uses a buyer-scoped entry in the existing in-memory QueryClient so a buyer can review order history and return to the same attempt. Auth cleanup removes that entry on identity change. A reload requires authoritative reads before requesting another deliberate quote. Same-origin tabs exchange a purchase-completed notification with no account or order data. Revealed keys stay in the mounted reveal control. [Checkout API](API.md#checkout-and-orders)

Quote preparation is a buyer- and navigation-entry-scoped query. The read shares its bounded in-flight request across StrictMode remounts. The page starts it when cart work resolves and requires explicit renewal for expiration, a changed quote or an error. When a confirmation starts, a buyer-specific session storage marker records that a review may be needed after reload. The marker contains a flag only. The retry key and signed payload remain in the existing in-memory cache. After reload, an unresolved marker requires deliberate review and fresh cart and order reads before another quote. Success and detail routes use the same mounted key reveal component. [Checkout verification](TESTING.md#task-0102-checkout-and-orders-refinement)

## Operations

The Go process uses an optional environment-configured pgx pool with a startup connectivity check, bounded SQL execution and shutdown after HTTP draining. Retired application health routes stay retired. PostgreSQL Compose retains its independent database startup check. Forward migration, development enrollment and seeding, Neon demo provisioning, and read-only schema comparison are explicit operator workflows. Disposable verification provisions its own role-separated PostgreSQL instances. Runtime packages do not depend on tooling.

The production Docker image serves the Vite build and API from one Go listener. Go keeps JSON error contracts for API paths and provides the application document for browser deep links. The container runs as a non-root user and opens PostgreSQL with the runtime login. Render terminates HTTPS at the public origin. [Deployment guide](DEPLOYMENT.md)

References: https://vite.dev/guide/features ; https://www.postgresql.org/docs/18/pgtrgm.html ; https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html .
