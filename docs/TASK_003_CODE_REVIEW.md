# Task 003 — Architecture & Code Review

Date: 2026-12-04
Status: Implementation reported complete; acceptance pending remediation and verification.

## Scope and evidence

Static review of `Marketplace_Eneba_review.tar.gz` (112 files, including 111 text files and one PNG). Reviewed the seven migrations, four views, audit, seed and verification SQL, six generated queries, sqlc configuration, Go connection and transaction infrastructure, integration tests, frontend foundation and relevant project documentation. The archive excludes `.git`, dependencies, environment secrets and AI transcripts. No local PostgreSQL instance, native AI transcript, Git diff against Task 001 or independently reproduced runtime results are available from the archive itself. No tests were run for this review. Agent-reported results are not independent acceptance evidence.

## Accepted design

- 25 application tables, ten named enums, four ordinary views, seven Goose migration groups; no unexpected domain tables.
- CatalogItem/Product/Offer/DigitalKey separation; specialty tables, derived inventory and price; no business JSONB or generic soft delete.
- Explicit FK deletion policies and composite order-item/key foreign keys (`006_orders_payments_idempotency.sql:64–74`).
- Integer money bounds, reference-price pair checks, safe numeric multiplication in line totals, canonical email, digest lengths, scoped idempotency and single-value CHECKs for order/payment states.
- Partial key availability and cover indexes; supporting composite UNIQUE constraints are intentional.
- Seed inserts rather than overwrites; transactional audit. Fixed clock and aging of demo sales documented.
- `pgxpool` bounded configuration, safe connection errors, transaction callback using a shared executor and separate rollback cleanup context.
- Frontend FSD foundation, single QueryClient, Oxc tooling, typed error mapping, localization and removed application health routes.
- Only generated `models.go` exceeds 150 lines among archived Go/TS/TSX/CSS/MJS files (707 physical lines); do not manually split it. Existing generated-code exemption applies.

## Findings

Severity: P0 critical integrity/security defect; P1 pre-feature remediation; P2 convention/quality; P3 later improvement. No proven P0 production exploit was found in the static review.

| ID | Priority | Evidence | Finding and recommended action |
|---|---|---|---|
| R01 | P1 | `backend/db/seeds/development.sql:1–5`; `backend/internal/storage/postgres_integration_test.go:21–35`; `backend/db/verification/{seed_replay,explain}.sql` | Operational safety relies on instructions and connection variables. A wrong database URL can run seeds or diagnostic writes against another database. Add a fail-closed development/test entry point: explicit opt-in, allowlisted disposable DB identity and non-production credentials; verify current database before writes. Keep production/demo provisioning separate and intentional. The seed replay and explain transactions roll back rows, but sequence increments can survive rollback and diagnostics consume resources. |
| R02 | P1 | `backend/db/migrations/002_catalog.sql:120–171`; `003_marketplace_inventory.sql:60–70`; `backend/db/verification/explain.sql:16–19,29–60` | Shared eligibility views are useful but the nested joins, semantic duplicate anti-join and correlated stock count deserve realistic end-to-end plan checks. Current volume fixture creates 5,000 default-DRAFT items and products and 10,000 INVALID keys on one offer; larger-volume EXPLAINs repeat only raw trigram/key lookups. The eligibility/min-price query is measured only before expansion. Add a published, subtype-compatible fixture with covers, many active offers and varied key counts; measure actual visible-product/offer/min-price queries and representative batched catalog reads. Do not remove views or add caches without evidence. |
| R03 | P1 | `backend/cmd/server/main.go:43–57`; `backend/internal/platform/config/database.go` | DB is optional and its pool is scoped inside startup block, never injected into router or application dependencies. This is valid for today's HTTP shell but unsuitable as the feature composition root. Before feature routes require DB, wire the pool explicitly and require configured DB for DB-backed application mode; no silent nil dependency. Preserve independent frontend startup and no HTTP health endpoints. Do not build an elaborate DI container or speculative repositories. |
| R04 | P1 | `backend/sqlc.yaml:1–11`; `backend/internal/storage/dbgen/models.go:502–510` | `VariantKey interface{}` in generated view row undermines strict typing. Verify explicit text casts for the CASE expression and view output, or a narrow column override; require concrete type if the model remains generated. Check actual PostgreSQL column type and regeneration. `omit_unused_structs` may remove the unused model but does not by itself resolve underlying inference. |
| R05 | P1 | `backend/internal/storage/transaction.go`; `backend/internal/platform/database/pool.go`; `backend/internal/storage/postgres_integration_test.go:23–30`; `transaction_integration_test.go` | Transaction helper is sound as infrastructure, but all tests use one connection and the commit/rollback test uses a session-local temporary table. Add a durable disposable fixture and independent observer connection; verify rollback on callback error, cancellation/deadline and panic, and bound transaction acquisition. Full concurrent checkout remains Task 010. Keep actual pgx/sqlc handles in infrastructure. |
| R06 | P1 | `docs/DOMAIN_DESIGN_ROADMAP.md:864,872` and earlier milestone table | Roadmap still explicitly requires /readyz, /healthz and /api/v1/health despite the approved removal. Update active baseline and gates; preserve historical implementation evidence. Compose PostgreSQL healthcheck is separate infrastructure, not an HTTP endpoint. |
| R07 | P1 | `backend/db/runtime_grants.sql`; `backend/README.md` | Grants are additive and assume a fresh dedicated non-owner role. Do not claim existing broad privileges are revoked. Verify all six typed reads with a restricted role plus negative key/hash/write/schema probes. Document local owner convenience as dev-only; require restricted role in deployment where supported. Ensure tooling avoids credentials in command line, captured diagnostics and logs. Actual credential exposure from report cannot be reconstructed from archive. |
| R08 | P2 | `backend/sqlc.yaml`; `dbgen/models.go:449,603,656,687` | Standard generator naming and broad model emission. Set initialisms [id, url, sku, csrf]; evaluate omit_unused_structs and nullable-pointer emission with pinned sqlc. Keep one package for now; no hand edits. Check regenerated diff and query integration tests. `OrderNumber pgtype.Int8` is inference mismatch, not DB nullability: PostgreSQL identity is inherently NOT NULL; explicit NOT NULL or narrow override can make generated intent clearer if model is retained. |
| R09 | P2 | `backend/internal/platform/database/`; `backend/internal/storage/` | DB responsibilities are spread over two directories, although dependency direction is currently valid. Prefer one coherent persistence infrastructure root (platform/database with generated child, or storage with pool/transaction/generated). Preserve consumer-owned domain ports and map generated rows at adapters when actual features arrive. Avoid duplicated abstractions or 25 hand-written mirror models. |
| R10 | P2 | `backend/db/audit.sql:7–73`; `backend/internal/storage/audit_integration_test.go` | Audit implements 12 rule branches; tests exercise nine scenarios. Add direct cases for incompatible item-level game details, missing GAME details, invalid banner route and unrecognized title key; verify valid DLC optional details and canonical durations. Some audit branches overlap; test behavior, not raw branch count. Add inactive offer/seller vs out-of-stock distinction to query tests. |
| R11 | P2 | `backend/db/queries/marketplace.sql:1–15` | `GetOfferAvailableKeyCount` returns no row for inactive/nonvisible offer and zero for eligible but out-of-stock; name could imply raw inventory count. Document or rename to make eligible-stock semantics explicit. Minimum-price no-row must map to absent price, never zero. Validate limits at future use-case boundary. Cart reason-specific reads require separate projections, not inference from one filtered view. |
| R12 | P2 | `AGENTS.md:45`; `docs/IMPLEMENTATION_REPORT.md:127` | Transcript link uses 003-database-data-access-foundation.md, contrary to current <stage>_<order>_<description>.md convention. Reconcile filename/index/link with actual transcript, preserve content. Archive excluded transcripts; verify separately, do not claim inspected. |
| R13 | P2 | `frontend/scripts/check-architecture.mjs:8–126`; `docs/ENGINEERING_STANDARDS.md` | Existing checker covers common FSD imports, TSX type declarations, literal JSX copy and CSS checks. It is not complete proof of architecture or i18n (e.g. JSX expression literals and some alternate import syntax). Add focused negative fixtures for checks as needed. Add a local backend line/dependency gate that prohibits domain/application/transport imports of dbgen/pgtype; allow composition/infrastructure and tests. No CI workflows. |
| R14 | P3 | `backend/db/migrations/001_reference.sql`, `003_marketplace_inventory.sql`; future asset rendering | Optional platform icon/seller logo paths do not have the same restrictions as catalog/banner paths. Define one safe asset URL policy before rendering these fields; do not broaden scope to external image fetching. |
| R15 | P3 | `compose.yaml`; `backend/db/migrations/003_marketplace_inventory.sql`; `006_orders_payments_idempotency.sql` | postgres:18 floats across patches; optionally pin patch or digest for repeatable test environment, with intentional upgrade process. SOLD terminal transitions and immutable history are application/privilege invariants, not enforced by status CHECKs alone; add transactional tests in checkout milestone. Do not introduce generic triggers now. |

## Architecture recommendation

Keep sqlc as infrastructure, generated code as generated. Use one generated package with named SQL files per domain; splitting generators by domain now risks duplicated enum models and needless mapping. Revisit only when measured coupling or generation size makes it valuable. Application/domain/transport must not expose generated rows or pgtype; future adapter mapping is the boundary. Domain types use native Go types or justified value objects. No public serialization of User, Session or DigitalKey persistence rows.

Suggested generator experiment (not a verified replacement configuration):

```yaml
initialisms: [id, url, sku, csrf]
omit_unused_structs: true
emit_pointers_for_null_types: true
```

Keep `emit_empty_slices: true`. Test the impact on pgx UUID/time/null semantics; use narrow overrides only if needed. Do not force global overrides, add a UUID dependency, or change DB types merely for aesthetic output. Retain generated types where they are actually used.

## References

- sqlc configuration: https://docs.sqlc.dev/en/v1.31.1/reference/config.html
- sqlc type overrides: https://docs.sqlc.dev/en/latest/howto/overrides.html
- PostgreSQL identity columns: https://www.postgresql.org/docs/18/ddl-identity-columns.html
- PostgreSQL privileges: https://www.postgresql.org/docs/18/ddl-priv.html

## Acceptance

Task 003 remains awaiting acceptance. Agent-reported tests are encouraging; rerun the documented checks and inspect the resulting Git diff after focused remediation. No public marketplace features, new business tables, health endpoints or CI/CD should be added in this review stage.
