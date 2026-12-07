# Architecture decision log

Status: planning baseline. Native CSS Modules without Sass is explicitly agreed; other technical selections are proposals from the planning conversation and may be revisited with the author. All decisions should have an owner/reason and date when accepted or superseded.

| ID | Decision | Rationale / trade-off |
|---|---|---|
| ADR-01 | React TS / Vite / CSS Modules + native custom properties (agreed) | Meets assignment and supports reference-driven theming without unnecessary Sass or framework styles. Plain media queries; no preprocessors unless demonstrated need. |
| ADR-02 | Go modular monolith + REST (proposed) | Explicitly allowed; straightforward boundary and deployment, opportunity to learn Go. PHP/Laravel would also satisfy spec. Standard net/http preferred; Chi optional if justified. |
| ADR-03 | PostgreSQL + pgx/sqlc + migrations (proposed) | Strong constraints and transactions, typed SQL, trigram search. Requires compatible host and extension. Avoid ORM/Redis/search cluster for MVP. |
| ADR-04 | Logical homepage providers (proposed) | Separates content data and logic without distributed infrastructure. Interpretation of “own backend service or database”; document to evaluator. |
| ADR-05 | Opaque DB sessions, same-origin API (proposed) | Easy revocation and ownership checks, reduced cross-site complexity. DB lookup is acceptable at demo scale; no JWT needed. |
| ADR-06 | Synthetic keys and simulated payment, integer EUR cents (proposed) | Explicit shortcut allowed; focus on concurrent inventory allocation, idempotency and user flow rather than payment integration. No real charges. |
| ADR-07 | Guest cart + account cart merge (proposed) | Preserves shopping before sign-in; complexity bounded with absolute quantity updates and idempotent additive merge. |
| ADR-08 | Same-origin SPA served with Go, persistent managed DB (proposed) | Simpler auth/deployment; hosting provider not chosen or verified. Alternative reverse proxy if free-tier constraints require. |
| ADR-09 | Audit-derived palette with separately marked approximations (proposed) | Measured values are evidence, not original token names. Exact media rules and offers screen missing; use documented approximations. |
| ADR-10 | No real reference assets without permission (proposed) | Unofficial demo with licensed or original assets and synthetic data; font fallback until license checked. |
| ADR-11 | `frontend/` and `backend/` independent apps in one repository (agreed 2026-12-03) | Independent build, dependencies and configuration; shared HTTP contract and optional same-origin packaging. No workflows yet. |
| ADR-12 | FSD with widgets, slice-owned public APIs and 150-line implementation limit (agreed 2026-12-03) | Maintainable small modules; avoid artificial fragmentation. |
| ADR-13 | Axios behind typed transport, explicit Go constructors and narrow ports (proposed) | Align with review feedback while retaining idiomatic Go and avoiding framework-driven architecture. |
| ADR-14 | Oxc lint/format (agreed 2026-12-03) | Oxlint + Oxfmt; no standalone ESLint, Prettier or EditorConfig; native Go tools unaffected. Separate targeted CSS token validation. |
| ADR-15 | Alias and ownership conventions (agreed 2026-12-03) | Relative within module; `@/` public imports across boundaries, dedicated type files and named configuration/constants. |
| ADR-16 | Central i18n and error codes (agreed policy; i18next and shared JSON contract proposed) | English default/fallback, no static UI copy in components; stable error codes decoupled from localized text. |
| ADR-17 | React performance policy (agreed 2026-12-03) | Avoid speculative memoization, redundant state and duplicate requests; resource-specific freshness and measured review, not blanket refetch suppression. |
| ADR-18 | Process liveness and local database isolation (Task 001, 2026-12-04, partially superseded by ADR-20) | The original Task 001 smoke routes verified Vite forwarding. Compose owns an independent local PostgreSQL volume. Backend database readiness begins when a connection pool is introduced. |
| ADR-19 | Mirror public error codes with parity tests (Task 001, 2026-12-04) | The small shared JSON registry records HTTP status by code. Go and TypeScript keep native typed definitions that are checked against the registry without runtime filesystem coupling or code generation. |
| ADR-20 | Remove the temporary application smoke routes (2026-12-04) | The startup demonstration served its purpose. The root route renders a localized application shell and the Vite proxy and independent PostgreSQL setup remain available for marketplace features. |
| ADR-21 | Implement the Section 17 physical schema (Task 003) | Ordered Goose migrations own the schema. sqlc consumes the same files, pgx owns connection and transaction execution, and a repeatable SQL audit covers cross-table invariants. |
| ADR-22 | Share catalog eligibility in PostgreSQL (Task 003) | Read views centralize publication, subtype, reference and offer eligibility. Internal sqlc queries derive available inventory and prices without selecting key values. |
| ADR-23 | Consolidate database infrastructure (Task 003.1) | Pool, transaction executor, sqlc output and PostgreSQL tests live in `internal/platform/database`. Future adapters map persistence rows to native business and transport types. |
| ADR-24 | Verify using a fresh, marked PostgreSQL target (Task 003.1) | Container isolation, a dedicated owner, server-side database identity and explicit opt-in protect seed, write checks and rollback. Deliberate upward migration uses a separate operator path. |
| ADR-25 | Separate database workflows with the Go CLI (Task 003.2) | Existing native tools keep orchestration portable. Persistent development requires dedicated enrollment, destructive verification uses fresh run-owned PostgreSQL, and schema comparisons use read-only target snapshots. Guards remain outside the application migrations. |
| ADR-26 | Share product summaries across catalog and homepage (Task 005) | Migration 008 adds read projections without new application tables. The homepage selects providers from active database configuration and reports partial failures. The catalog uses bounded offset pagination and one lookahead row. |
