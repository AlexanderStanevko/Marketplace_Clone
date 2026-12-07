# Task 003.2 — Engineering Standards & Tooling Consolidation

**Status:** Approved remediation scope; implementation and verification pending.  
**Baseline:** Task 003.1 repository snapshot, December 7, 2026.  
**Objective:** Complete the foundation remediation before business feature development. Preserve the approved domain model and working functionality while making configuration, semantic constants, tooling and database workflows consistent, portable and safe.

## 1. Authority and scope

Read `AGENTS.md`, `README.md`, `backend/README.md`, `docs/ENGINEERING_STANDARDS.md`, `docs/DOMAIN_DESIGN_ROADMAP.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/TESTING.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`, `docs/IMPLEMENTATION_REPORT.md`, `docs/TASK_003_CODE_REVIEW.md` and `docs/TASK_003_REFACTORING_PLAN.md`. Inspect the current working tree, including untracked files. This plan supersedes outdated tooling and seed instructions, not the domain design. Preserve existing user changes and history. The preceding review is evidence to investigate, not proof that the current checkout still contains every issue.

Retain the Go modular monolith, React/TypeScript foundation, PostgreSQL 18, Goose, pgxpool, sqlc, 25 agreed application tables, 10 enums, four required views, seven logical migration groups, existing SQL eligibility semantics, restricted runtime role, original frontend foundation and Oxc tooling. Preserve the consolidated `internal/platform/database/dbgen` package and current verified generator configuration. Do not implement new business features, HTTP health/readiness endpoints, generic frameworks, CI/CD, or speculative modules. Keep Compose's PostgreSQL infrastructure healthcheck. No commits or destructive operations on existing user data without explicit authorization.

## 2. Permanent engineering standard (E01, E02, E04, E10, E11)

Integrate the following normative requirements into `docs/ENGINEERING_STANDARDS.md` and a concise mandatory summary into `AGENTS.md`. Reconcile superseded wording; do not append contradictory duplicate rules. Apply to existing handwritten backend, frontend and project tooling, as appropriate to each language. The frontend's existing i18n, CSS token, typed DTO, FSD and Oxc requirements remain unchanged.

### Semantic constants, configuration and source ownership

1. No unexplained or repeated semantic magic strings/numbers, hardcoded business values, credentials or machine-specific filesystem paths in handwritten code. Name values by meaning, not their spelling. A repeated value is not necessarily the same rule; deduplicate knowledge, not coincidental numeric equality.
2. Represent domain statuses, product types, currency codes, operation IDs, stable error codes, business limits and other finite concepts using named typed constants, enums or small value objects when justified. Preserve database enum and contract compatibility. Use standard-library constants and helpers where available (e.g., `http.MethodGet`, `http.StatusOK`, `time.Second`).
3. Environment-dependent settings belong in validated configuration. Fixed technical defaults and protocol constants belong to their owning packages. Pass configuration explicitly through constructors or function arguments. Use typed configuration/options structures for cohesive policies; choose a concrete struct over a functional-options pattern unless the latter has a real benefit. No ad hoc `os.Getenv` in business services, no environment-dependent values scattered through implementations, no secrets in default values.
4. Keep one authoritative definition per rule in its natural scope; do not create an all-purpose constants package, constants for every literal, mutable globals, or unnecessary abstraction layers. Package-private constants are preferred for package-local details. Export only genuinely shared contracts. Fixed defaults are not automatically environment variables.
5. Use one consistent source for protocol identifiers, HTTP routes, headers, stable log attributes/event IDs, environment variable names, query/cache keys and storage keys. Reuse typed error and API contracts. Keep diagnostic prose local where it is not a stable machine identifier. Structured logging may use `slog` directly; do not invent a logging framework.
6. Resolve filesystem paths using explicit root locations and native path utilities (`filepath.Join` for filesystem paths, slash-separated import/URL paths where appropriate). Do not depend on a particular developer machine or brittle `../../` traversal at runtime. CLI commands may accept `--root` or reliably discover the backend module root, validate it and fail clearly. Do not silently search arbitrary parent trees. Static packaged files may use `go:embed` when its package-local constraints and lifecycle make it useful.
7. All handwritten application/business SQL belongs in `backend/db/queries/` (or an agreed domain-specific SQL source under it) and is called through sqlc-generated typed queries. Keep migrations, seeds, guards and operational/verification SQL in their corresponding SQL source directories. Never construct user-influenced SQL via concatenation or interpolation. Use bind parameters for values; where SQL identifiers cannot be bound, use trusted fixed identifiers or strict validation and correct identifier quoting. Do not write an SQL parser or query builder to avoid using sqlc.
8. Short diagnostic or test-specific SQL (e.g. backend PID, deliberate constraint probes) may remain local when self-contained and clearer. Extract long or reusable verification SQL into dedicated SQL fixtures or named test queries. Do not generate application models for incidental test probes. Generated SQL and generated `Scan` interface signatures are exempt; change their authoritative inputs, never the generated files.
9. Keep ordinary local struct literals, array indices, zero-value checks, empty strings, boolean flags, conventional syntax, test fixture values and clear local arithmetic where the meaning is self-evident. Use constructors when shared creation policy or validation exists, not solely to hide a literal. Do not force constants for `0`, `1`, `nil`, `""`, package import paths, JSON struct tags or fixed CLI syntax. Do not externalize all SQL DDL constants or seed values into Go configuration.
10. If a business invariant must be enforced independently in SQL constraints and application validation, preserve database enforcement and keep the values aligned through documented contracts and boundary/parity tests. Never weaken a constraint to achieve textual DRY. Frontend UI limits remain subordinate to backend authority. Do not add code generation solely for small stable mirrors.
11. Prefer established standard-library and existing project tools over custom infrastructure. Tools must use explicit inputs, bounded execution, safe diagnostics, deterministic results and narrow ownership. No custom CLI parser, process framework, migration engine, logger, Docker client or universal linter.
12. Enforce mechanically detectable rules through existing local checks and focused tests. Review semantic cases manually. Every exception must have a concrete reason and narrow scope. Avoid blanket exemptions and mechanical transformations that make code harder to read.

## 3. E01–E04, E11 — Concrete configuration and code remediation

Review all handwritten files, not only the examples below. Use findings as a targeted starting point.

| Baseline source | Required action |
|---|---|
| `backend/internal/platform/database/pool.go` | Name pool lifetime/idle defaults (currently 30 min/5 min), explicit connection policy and PostgreSQL runtime-parameter names. Put cohesive lifecycle options in the owning config/policy. Preserve intended behavior, including zero minimum pool values and current DB timeout semantics. |
| `backend/internal/platform/config/database.go` and `pool.go` | Establish a single authoritative database settings validator used by environment loading and `Open`, including direct callers. Distinguish an intentionally unconfigured HTTP shell from a required database connection. Preserve 5s connect, 3s query, 8 max connections, existing 100ms–60s timeout and 1–64 pool bounds unless a justified change is separately approved. Document new externally configurable options only if actually introduced. |
| `backend/internal/platform/httpserver/response.go` | Standardize reusable HTTP header names and values, including Content-Type, Cache-Control, X-Content-Type-Options and request ID. Preserve JSON envelope and security headers. |
| `backend/internal/platform/httpserver/router.go` | Standardize stable structured log keys (request_id, route, status, duration_ms) and route conventions. Do not elevate local prose into a global registry. Preserve redaction. |
| `backend/cmd/server/` | Review timeout/address/log-level ownership, startup validation and graceful shutdown. Avoid extra wiring for nonexistent routes. |
| `backend/cmd/archcheck/` | Remove fragile root assumptions, centralize semantic directory and policy names, improve diagnostics and objective rules. |
| `backend/internal/platform/database/*_test.go` | Use shared test setup and named fixtures where meaningful; extract complex reusable verification SQL, retain short probes. |
| `frontend/` and contracts | Review existing API paths, query/config policies, error codes, route definitions, static UI copy and CSS token conventions. Correct actual violations without rebuilding the frontend. |

Tests must cover absent versus empty/invalid URL, bounds and direct construction of invalid settings, consistent default and explicitly configured lifecycle options, safe error messages and graceful pool closure. Do not use global mutable options or log connection URLs. Keep TLS and connection policy appropriate to the target, and do not silently override remote TLS settings.

## 4. E05, E09 — Cross-platform database CLI

Replace `backend/scripts/dbverify.ps1` and `backend/scripts/disposable-postgres.ps1` with a small Go CLI. The old scripts contain approximately 250 lines of orchestration, not just shell launch commands. Use the existing Docker CLI, pinned Goose, psql/libpq as appropriate, sqlc and Go tools. Use the standard `flag.FlagSet`/`os/exec`/`context` facilities by default; no homemade argument parsing or external CLI framework without a demonstrated need. Do not reimplement established tools. Prefer a thin composition layer and focused helpers.

Suggested ownership (adapt file names to actual responsibilities, no empty packages):

```text
backend/
├── cmd/
│   ├── server/
│   ├── archcheck/
│   └── dbverify/main.go
├── internal/
│   ├── platform/
│   └── tooling/dbverify/
│       ├── config.go
│       ├── runner.go
│       ├── docker.go
│       └── focused workflow implementations and tests
└── db/
    ├── migrations/
    ├── queries/
    ├── safety/
    ├── seeds/
    └── verification/
```

This layout is a guideline; do not create an abstraction per command invocation or move app code into tooling. Runtime server packages must not import tooling. Preserve existing pinned versions and document tool availability checks. Use structured argument slices, never `sh -c`/PowerShell command strings. Resolve tool paths explicitly or through PATH. Validate CLI arguments and unknown flags, return nonzero exit codes on failures, show help and meaningful errors. Support `--root` or reliable validated root discovery; document execution from `backend/`.

### Required workflows

| Example invocation from `backend/` | Purpose and constraints |
|---|---|
| `go run ./cmd/dbverify verify --confirm-disposable` | Fresh isolated database; migrations, negative target checks, guarded rollback/reapply, seeds/replay, audit, role verification, integration tests and query plans; remove only run-owned resources. |
| `go run ./cmd/dbverify verify --confirm-disposable --race` | Same safety and tests with compatible Linux/CGO race execution where necessary. |
| `go run ./cmd/dbverify migrate-up` | Intentional forward provisioning using protected explicit migration connection configuration; no seeding, down/reset, or automatic runtime invocation. |
| `go run ./cmd/dbverify seed-development --confirm-development` | Insert-only seed on a separately enrolled persistent local development database; no destructive test/rollback operations. |
| `go run ./cmd/dbverify schema-check` | Read-only drift check against an explicitly supplied target; fresh disposable reference schema permitted, no writes to the target. |

Exact flags can be refined for safety/usability; document the final commands. Provide a separate explicit development enrollment/setup procedure (see §5). Do not combine workflow modes with ambiguous booleans. Keep runtime configuration separate from tooling migration, test and development credentials. Document prerequisites (Docker, Goose, Go, and psql if needed); do not introduce a requirement for PowerShell, Bash or Windows-only paths for the CLI itself.

### Process and diagnostic requirements

- Use bounded context for each external process and an overall workflow deadline, including startup readiness polling. Support cancellation and platform-appropriate process termination; test cleanup after failure and cancellation. Do not assume killing a parent process removes its descendants or Docker resources.
- Use fresh per-run identities, cryptographically secure temporary credentials, explicit role/database arguments rather than implicit outer variables, loopback-only random host ports, and read-only mounts where appropriate. Generate URLs with `net/url` or equivalent structured encoding; parse and validate the actual effective connection target including options, not just its printed URL. Reject conflicting target overrides. Use dedicated local role credentials and remote TLS only where intentionally supported.
- Keep secrets out of command-line args, command previews, logs, errors and reports. Pass required secrets through scoped child environment or protected input/files; do not mutate global process environment. Avoid printing tool output wholesale. Provide step, tool, exit code, safe failure category and sanitized/allowlisted diagnostics; redact encoded variants or suppress unsafe raw output. Test redaction with fake credentials, including failure paths. Document that local privileged Docker/process inspection is outside this guard's threat boundary.
- Track only resources created by the current run. If startup succeeds but output/ID parsing fails, use the known unique run identity and verify ownership before cleanup. Use a separate bounded cleanup context; preserve original error and report cleanup failure separately. Never use global prune, `compose down -v`, arbitrary container removal, or automatic cleanup of pre-existing resources. No automatic seeding/reset of the user database.
- Preserve all Task 003.1 operational coverage, including unauthorized migrated decoy, missing opt-in, wrong marker, unapproved Goose down, restricted-role denial probes, schema counts, seed replay, audits, transaction tests and EXPLAIN. Remove old `.ps1` wrappers only once replacement behavior is verified; update all active references. Historical report entries remain truthful.
- Add unit tests around CLI validation, command argument construction, timeout/cancellation, failure diagnostics and cleanup ownership. Use small fakes for process orchestration when useful, and actual Docker/PostgreSQL for integration evidence. Test native Windows and Linux execution where available; do not claim macOS verification unless actually run.

## 5. E06 — Persistent development versus disposable testing

Separate database lifecycle and authorization. Do not weaken the existing fail-closed SQL guard simply to enable persistent development.

| Mode | Target | Allowed operations |
|---|---|---|
| Development | Explicitly enrolled local database, normally Compose with persistent volume, separate development credentials | Intentional forward migration, non-destructive seed/reseed, read-only audit, development app activity. No test fixture replay, destructive rollback or reset by the development seed command. |
| Testing | Fresh disposable isolated database, dedicated owner/runtime roles and per-run marker | Guarded up/down/reapply, seed/replay, performance fixtures, negative probes, integration tests. Cleanup only run-owned resources. |
| Demo/deployment | Explicitly selected persistent remote/local database with appropriate runtime and migration roles | Intentional forward migration and ordinary application behavior. No synthetic seeds or destructive test tooling; separate approved provisioning if needed. |

The current `db/safety/assertion.sql` defines `foundation_verify.assert_disposable()` using database name, exact session settings, owner role and server-side identity marker; `db/seeds/development.sql` calls that disposable guard. All seven Goose Down sections also call it. The CLI must preserve the disposable authorization semantics and add a separate persistent-development authorization path. Marker/name/loopback/flag alone are not authorization; privilege separation and connected target validation matter. Do not simply make `assert_disposable()` accept development databases.

- Define a distinct development marker/guard and explicit enrollment procedure, limited to a deliberately selected local development database. Verify actual server, database, effective owner/login, identity and opt-in. Prefer enrollment at deliberate local provisioning; an existing database requires explicit owner authorization and read-only inspection first. No command may silently mark or reclassify an arbitrary database as safe. Do not store credentials/markers in tracked files; marker is identity evidence, not a credential.
- Shared seed data remains one deterministic insert-only source. Guard direct psql entry points **and included write fragments** so neither CLI bypass nor direct invocation permits unintended writes. Use the same database connection/transaction for authorization and writes. Keep testing-only replay, performance fixtures and rollback tied exclusively to disposable authorization. Distinct development/test entry points may share seed content without weakening the stronger testing checks. Keep verification schema separate from 25 application tables; document non-application objects.
- Development reseed must preserve purchases, SOLD keys and user activity. Audit before commit; rollback if audit fails. Never reset data or overwrite conflicting records. Preserve fixture clock and explain the 30-day Best Sellers behavior. Keep seed and migration execution explicit, not on server startup.
- Verify positive enrollment and two seed runs on a dedicated persistent development test instance; restart and demonstrate preservation of a later purchase. Verify development commands refuse an unmarked but migrated target, wrong target/role/marker, missing opt-in and test/deployment identities; verify development identity cannot run destructive testing/down or performance workflows. Test direct SQL invocation refusal and included fragment safety. Never test these against real user/production data.
- Document how a developer can migrate and seed an authorized persistent Compose database, then start the app independently. Provide explicit configuration examples with placeholders only. Existing local databases are not automatically enrolled or changed during this task.

## 6. E07 — Schema drift and migration history

The previous remediation changed the contents of all seven unreleased migration files; the most substantive changes were catalog views, marketplace eligibility and order identity. A prior database may still report migration version 7 with older objects. A version match alone does not establish a schema match.

Implement a read-only schema-check workflow and run it against an explicitly authorized local target if available. Compare the connected target against a freshly migrated reference of compatible PostgreSQL version. Use existing tools (`pg_dump --schema-only` with appropriate no-owner/no-privileges options and careful normalization, or deterministic catalog queries) and compare application objects, columns/defaults/identity/nullability, enums, keys, constraints, indexes, views and migration records. Account for intentional guard/role/extension or environment differences separately; do not hide meaningful schema differences. Do not expose function bodies or schema metadata containing secrets; no data dumps. Report target identity safely, actual comparison scope, differing objects and migration status.

Do not repair drift automatically, edit Goose bookkeeping, run down/reset, drop a database, remove volumes or reapply migrations to the user's existing database. If drift exists, provide a concrete remediation proposal (non-destructive forward migration with verified backup/restore plan for retained data, or recreation only if the owner expressly confirms the target is disposable). Do not change deployed/applied migration history silently. Changes requiring an additive migration or new business schema need separate approval. Validate changes only on scratch databases. If the real target is unavailable, test the checker with matching and deliberately divergent disposable schemas and mark real-target verification as BLOCKED, not passed.

## 7. E08 — Architecture enforcement without a homemade universal linter

Keep native Go formatting, vet, tests and the existing architecture checker. Prefer existing standard tools for general lint; introduce no new lint dependency unless a real enforcement gap justifies it and its pinned version/rules are documented. Use focused AST-based checks for project-specific boundaries and detectable prohibited constructs, not raw regex scans of every literal. Expand beyond `parser.ImportsOnly` only as needed. Keep rule-specific fixtures, useful file/line/rule diagnostics and predictable exit status.

- Preserve layer restrictions: business domain/application/transport may not depend on sqlc generated types, pgx/pgtype/pgxpool, concrete database or module infrastructure. Test valid adapter/composition-root imports and invalid direct imports. Do not claim detection of every transitive leak; document limitations.
- Check machine-specific hardcoded paths in applicable handwritten runtime/tooling Go code; allow legitimate container-internal paths and explicit test fixtures where appropriate. Check identifiable inline application SQL in handwritten code; exempt generated code and documented short technical/test SQL. Detect only well-defined patterns, with explicit limitations and negative fixtures; no claim of complete detection of dynamic queries or secrets.
- Check stable protocol/route/status literals, policy thresholds or duplicate semantic values only where the context is objectively recognizable. Semantic ambiguity belongs in manual review or a targeted warning, not broad failing rules. Obvious literal exceptions from §2 must pass.
- Maintain the 150-physical-line rule; generated files remain exempt. For oversized handwritten tests/fixtures/utilities require a narrow documented exception and reason (e.g. explicit allowlist with file/reason or validated local annotation). A `_test.go` suffix alone is not a justification. Report exceptions; no artificial fragmentation.
- Preserve frontend architecture checks, i18n, tokens and Oxc. Review semantic constants and existing checks without adding another JS/TS lint/format stack.

## 8. E10 — SQL verification source ownership and performance

Keep the current six typed application queries and SQL views unless a demonstrable correctness problem demands a targeted correction. Do not rewrite measured optimization for aesthetics. Extract complex/reused handwritten test SQL (e.g. catalog/schema inspection) into dedicated SQL fixtures when clearer; do not move all one-line probes. Keep SQL names and bind values meaningful. Use explicit safe SQL loading (`go:embed` only for files in the embedding package tree, or validated root resolution). Preserve the performance fixture and EXPLAIN coverage, including the representative 24-variant batch. The diagnostic batch is not yet a production application query; future catalog work must verify its real batch path. Do not claim new speedups without measurements; retain disclosed single-product regression tradeoff.

## 9. E12 — Documentation and verification

Update `AGENTS.md`, `docs/ENGINEERING_STANDARDS.md`, root/backend/frontend READMEs as applicable, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/TESTING.md`, `docs/DECISIONS.md`, `docs/ROADMAP.md`, `docs/DOMAIN_DESIGN_ROADMAP.md`, environment examples and any relevant contracts. Replace active PowerShell-only commands and outdated disposable-only development seed wording. Distinguish new implemented behavior from future work. Preserve old reports and conversations; no retrospective falsification. No new health endpoints. Keep R14/R15 deferred exactly as before unless separately approved.

Run pinned `sqlc version`, `sqlc generate`, `sqlc compile`, verify deterministic output; Goose validation/up/down/reapply only against authorized scratch for destructive operations. Confirm 25 tables, 10 enums, four views, seven logical migration groups and pg_trgm. Verify restricted runtime role using all six reads and denial probes; verify cross-table audit, seed replay and key allocation constraints. Run full PostgreSQL integration and independent-connection transaction tests plus representative EXPLAIN plans through the new CLI, with race suite in compatible environment. Verify app startup without DB in shell mode, with valid DB config and safe failure for invalid config, graceful shutdown, retired routes absent.

Run `gofmt -l` for handwritten directories, `go mod tidy -diff`, `go run ./cmd/archcheck`, `go vet ./...`, `go vet -tags=integration ./...`, `go test -count=1 ./...`, `go build ./...` and `go test -race` in compatible environment, including new tooling. Frontend: `npm run lint`, `npm run format:check`, `npm run typecheck`, `npm run check:architecture`, `npm run test`, `npm run build`. Verify independent frontend startup and `git diff --check`. No suppressed checks, invented passes, or dependency upgrades unrelated to this task. Report exact commands, exit results, actual environment and failures/skips. Use isolated databases and do not expose credentials in output.

## 10. Finding matrix and acceptance criteria

| ID | Required result | Minimum verification |
|---|---|---|
| E01 | Semantic constant/config ownership standardized | Actual source diff and documented mandatory convention |
| E02 | Unexplained hardcoded semantic values removed | Manual review of handwritten source and focused checks |
| E03 | Unified validated DB configuration | Default, boundary, invalid/direct caller and shell-mode tests |
| E04 | Portable path resolution | Alternate working directory/root test, no personal machine paths |
| E05 | Go CLI replaces PowerShell orchestration | Native CLI help, invalid flags, authorized full verification, race and platform evidence |
| E06 | Persistent development/test separation | Positive/negative workflow and direct SQL tests, restart/reseed preserves purchase |
| E07 | Read-only schema drift checker | Matching/divergent fixture and actual local target check if authorized/available; report unresolved drift |
| E08 | Focused architecture enforcement | Positive/negative fixtures, explicit oversized test exceptions |
| E09 | Safe bounded process diagnostics and cleanup | Fake-secret, timeout, failure/cancellation and ownership tests |
| E10 | Clear application/test SQL source boundaries | SQL inventory/review, sqlc compile, unchanged test coverage |
| E11 | Stable protocol and logging vocabulary | HTTP and log regression tests, no credential exposure |
| E12 | Consistent documentation and full regression | Updated active references, actual commands/results, reports and transcript |

Execute incrementally: baseline inspection → standards/config → CLI/process safety → development/test separation → drift checker → targeted architecture/SQL changes → complete verification → documentation and final diff review. Preserve all unaffected work. Do not create Git commits. Do not proceed to Task 004.

Append `Task 003.2 — Engineering Standards & Tooling Consolidation` to `docs/IMPLEMENTATION_REPORT.md`, with E01–E12 status (`RESOLVED`, `ALREADY RESOLVED`, `PARTIALLY RESOLVED`, `DEFERRED`, `BLOCKED`), changed files, evidence, remaining limitations, final command reference and architecture, exact verification results, dependencies and rationale, real local DB drift status and remediation options if needed. Record R14/R15 as still deferred. Export the complete available native AI conversation following `AGENTS.md` naming and formatting (e.g. `docs/ai-logs/003_3_engineering-standards-tooling.md` if next index is 3), update the index, preserve actual chronology and disclose unavailable history or security redactions. Never fabricate results or history.

Task 003.2 is ready for independent review only after mandatory remediation and tests are verified. If an environment/authorization blocker prevents a required check, state it explicitly and do not claim unconditional completion. A verified implementation may still need a separately approved existing-database migration before foundation acceptance. Stop at this milestone.
