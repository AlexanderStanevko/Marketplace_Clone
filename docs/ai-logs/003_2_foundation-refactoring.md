# Task 003.1 — Foundation Refactoring & Architecture Alignment

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:1203 -->

## User

> [!TIP]
> # AGENTS.md instructions for D:\Projects\Internship\Marketplace_Eneba
>
> <INSTRUCTIONS>
> These AGENTS.md instructions replace all previously provided AGENTS.md instructions.
>
> # Agent instructions
>
> ## Authority and workflow
> - Read `docs/REQUIREMENTS.md`, `docs/ARCHITECTURE.md`, `docs/DESIGN_SYSTEM.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/ENGINEERING_STANDARDS.md` and the relevant roadmap task before editing. The assignment is the highest-level product authority; report conflicts instead of silently changing scope.
> - Work in small, reviewable increments. State the intended change, relevant constraints and verification plan; inspect existing code first. Do not re-scaffold, rewrite unrelated files or add dependencies without a concrete reason. Update docs/decisions when a design changes; ask for approval for materially different scope or architecture.
> - Native first: use standard browser/Go/PostgreSQL capabilities where sufficient. React + TS, Vite, CSS Modules and native CSS; Go modular monolith, REST, PostgreSQL. No Sass, Tailwind, CSS-in-JS, microservices, Redis or external search engine by default.
> - Prefer understandable code over elaborate abstractions. Avoid premature generic repositories, service locators and needless layers. Keep generated sqlc output separate and regenerate rather than hand-editing it.
>
> ## Frontend
> - Strict TypeScript; no unjustified `any`, unsafe casts, or duplicated API models. Local UI state stays local; TanStack Query owns server state; URL owns catalog filters. Add global state only if justified.
> - Compose reusable UI primitives; use `.module.css` and existing semantic tokens, never copy reference-site class names. No raw HEX/RGB colors outside theme/palette files except documented special cases (e.g. data-driven media). Use shared spacing and typography for repeated values; local one-off geometry is allowed when justified. Do not invent measured reference values.
> - Use real semantic HTML, labels, accessible names, keyboard controls, visible focus, disabled/loading/error/empty states, responsive layouts and reduced motion. Do not simulate buttons with clickable divs.
> - No hardcoded homepage content or product inventory in UI. Static UI copy belongs exclusively to centralized typed i18n resources; section renderers may be local; content arrives from backend. Use only approved assets and clearly mark demo checkout.
>
> ## Backend and data
> - Use Section 17 of `docs/DOMAIN_DESIGN_ROADMAP.md` for the domain schema. Goose migrations are the source for sqlc. Keep migrations explicit and use disposable databases for seed and destructive verification. The retired application health routes stay retired.
> - Validate and bound external inputs, reject unexpected and ambiguous fields where applicable, and normalize only according to field policy. Preserve passwords and activation key contents.
> - HTTP handlers decode/validate/authenticate and delegate; application services enforce business rules and own transaction boundaries. SQL is parameterized; use migrations, constraints and explicit transactions.
> - Store EUR amounts in integer cents. Never trust client prices, ownership, totals, payment status or inventory. Allocate each key once under database locks and unique constraints; retry with the same idempotency key after uncertain checkout outcomes.
> - Use opaque server-side sessions and secure cookie settings, CSRF defenses, password hashing, bounded input/rate limiting and resource ownership checks. Never expose inventory keys outside authenticated owned order details. Do not log secrets, passwords, session identifiers or key values.
> - Never run destructive database or Git commands against user data without explicit authorization. Seed/reset only disposable development databases. Never commit secrets, browser profiles, production data or unlicensed assets.
>
> ## Verification and delivery
> - Run applicable formatter, lint, typecheck, unit and integration checks; run production build and relevant E2E tests before completing a vertical slice. Report exactly which commands ran and failures or skipped checks. Do not fabricate results.
> - Critical paths: fuzzy search/filtering, quote changes, failed payment, concurrent purchase of last key, idempotent retry, order ownership and guest-to-login cart merge.
> - Record changes, limitations and next steps. Keep the complete real prompts and responses from every AI tool used, using the tool's export feature or original chat link. Do not replace full history with a summary or invent missing conversations. Review for accidental secrets before publishing; arrange a permitted submission method if redaction is needed.
>
> ## Mandatory engineering conventions
> - Two independent applications: `frontend/` and `backend/`. No GitHub workflow files, root npm workspaces or extra orchestration frameworks in this phase.
> - Follow `docs/ENGINEERING_STANDARDS.md`; maximum 150 physical lines for handwritten components, hooks, services, handlers, repositories and abstractions. Count imports, comments and blank lines. Exceptions for cohesive utilities, tests/fixtures, migrations and generated code require a documented reason. Do not game the limit with dense formatting or meaningless file splitting.
> - Enforce FSD public APIs and dependency direction; keep component props and domain/API types in the owning slice, not a universal types dumping ground. Use async/await, named endpoint constants, typed API responses and meaningful error/loading/empty states.
> - Go: explicit constructors, consumer-owned narrow interfaces, context propagation, clean DTOs/mappers, typed status constants, meaningful service/repository boundaries and AAA tests. Do not mechanically port C# naming or DI rules.
> - Run a local architecture/line-count check once implemented; report exceptions, test failures and unused code. Do not claim checks exist until implemented.
>
> ## Additional mandatory frontend conventions
> - Oxlint + Oxfmt only for JS/TS linting and formatting; Oxfmt sorts imports. No standalone ESLint, Prettier, EditorConfig or Stylelint. TypeScript typecheck stays mandatory; implement targeted architecture and design-token checks if needed. Go continues to use native tooling.
> - `@/` resolves to `frontend/src`; use relative imports within a slice/module, alias imports through public APIs across boundaries. No deep cross-slice imports or relative traversal across boundaries.
> - All named types/props are imported from dedicated co-located type/model files, not declared in component implementations. Keep endpoints, routes, error codes, cache/query keys, domain constants and configuration in their named owning files, never repeated in component code.
> - Initialize i18next/react-i18next once, default/fallback English. Every static user-facing string (including error/validation text and accessibility labels) belongs to a central typed locale namespace. Backend-driven data stays dynamic. Map stable public error codes through one shared contract and safe frontend translation resolver; never display raw backend errors.
> - Do not use blanket memoization, manual effect-fetching alongside TanStack Query, duplicate state, or a new QueryClient on render. Use stable normalized query keys, cancellation, per-resource freshness, targeted invalidation and identity-scoped cache. Keep StrictMode enabled. Review unnecessary rendering and unintended duplicate requests with profiling/network evidence; do not suppress legitimate revalidation or retries.
>
> ## Mandatory AI history and reviewer report
> - Update `docs/ai-logs/` and `docs/IMPLEMENTATION_REPORT.md` during every implementation task. Preserve previous entries in both records. A task is complete only after both records include the available evidence.
> - Keep each AI session or task in a separate Markdown file. Append all user prompts and assistant responses in chronological order and in their original language, including planning, implementation decisions, corrections, rejected approaches and troubleshooting. Use the native session export or saved transcript where available. Do not summarize, shorten, rewrite, selectively omit or fabricate conversation history.
> - Name transcripts `<stage>_<order>_<description>.md` with a three-digit stage and an increasing order within that stage. Add each file to the index in `docs/ai-logs/README.md`. Wrap each entire user message in a GitHub `[!TIP]` alert and each entire assistant message in an `[!IMPORTANT]` alert. Keep original message text intact inside the blockquote.
> - If any history is unavailable programmatically, disclose the gap and give manual export instructions. Review transcripts before publishing. Do not record credentials, secrets, session tokens or sensitive environment values. Disclose required security redactions and use a permitted private submission method when an eligible full transcript cannot be published.
> - Maintain a concise English report for Eneba engineers. For each task record scope, implementation, architecture rationale, applied patterns, rejected alternatives, dependency justification, changed files/modules, commands and actual test results, security and performance, AI involvement, limitations, technical debt and planned work. Separate verified behavior from proposals or gaps. Never claim an unexecuted or failed check passed.
>
> </INSTRUCTIONS>

<!-- native-message:1205 -->

## User

> [!TIP]
> <environment_context>
>   <current_date>2026-12-07</current_date>
>   <timezone>Europe/Vilnius</timezone>
>   <filesystem><workspace_roots><root>D:\Projects\Internship\Marketplace_Eneba</root></workspace_roots><permission_profile type="disabled"><file_system type="unrestricted" /></permission_profile></filesystem>
> </environment_context>

<!-- native-message:1210 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: c:\Users\DARDAWILL\.codex\attachments\e2573b9d-d57a-4b36-b718-3847a537102b\Pasted text.txt
>
> ## Open tabs:
> - Pasted text.txt: c:\Users\DARDAWILL\.codex\attachments\e2573b9d-d57a-4b36-b718-3847a537102b\Pasted text.txt
> - TASK_003_REFACTORING_PLAN.md: docs/TASK_003_REFACTORING_PLAN.md
> - TASK_003_REFACTORING_PLAN (1).md: docs/TASK_003_REFACTORING_PLAN (1).md
> - typography.css: frontend/src/shared/styles/tokens/typography.css
> </external_ide_context>

<!-- native-message:1211 -->

## User

> [!TIP]
>
> # Files pasted by the user:
>
> ## "# Task 003.1 — Foundation Refactoring & Architecture Alignment ## 1. Objective …": C:\Users\DARDAWILL\.codex/attachments/e2573b9d-d57a-4b36-b718-3847a537102b/Pasted text.txt
>
> Pasted text contains the user's request.
>
> ## My request:
>
>
>
> **Attachment · Pasted text.txt (verbatim)**
>
> # Task 003.1 — Foundation Refactoring & Architecture Alignment
>
> ## 1. Objective
>
> Task 003 — Database & Data Access Foundation has been implemented but has not yet received final acceptance.
>
> An independent static architecture and code review identified several weaknesses, inconsistencies and engineering improvements that must be addressed before implementing marketplace business functionality.
>
> Refactor the existing implementation according to the approved remediation plan. Bring the project structure, source files, generated code, database infrastructure, SQL logic, verification mechanisms, tests and documentation into alignment with the established project conventions.
>
> This is a focused foundation remediation task, not a new feature implementation task.
>
> Do not re-scaffold or rewrite the project from scratch.
>
> ## 2. Mandatory source documents
>
> Before making any changes, read the following documents in their entirety:
>
> - `AGENTS.md`
> - `README.md`
> - `docs/TASK_003_REFACTORING_PLAN.md`
> - `docs/TASK_003_CODE_REVIEW.md`
> - `docs/DOMAIN_DESIGN_ROADMAP.md`
> - `docs/ENGINEERING_STANDARDS.md`
> - `docs/ARCHITECTURE.md`
> - `docs/DATABASE.md`
> - `docs/API.md`
> - `docs/DECISIONS.md`
> - `docs/ROADMAP.md`
> - `docs/TESTING.md`
> - `docs/IMPLEMENTATION_REPORT.md`
>
> The primary remediation instruction is:
>
> [Task 003 Refactoring Plan](docs/TASK_003_REFACTORING_PLAN.md)
>
> The supporting technical review, including finding identifiers R01–R15, evidence, file locations and recommendations, is available in:
>
> [Task 003 Code Review](docs/TASK_003_CODE_REVIEW.md)
>
> The previously proposed refactoring plan is now approved for implementation, subject to the explicit decisions and constraints in this task.
>
> The Domain Design Roadmap remains authoritative for business requirements and database design.
>
> This instruction takes precedence over outdated references to previously removed functionality and unresolved implementation choices in the remediation plan.
>
> If a material contradiction is discovered, document it rather than silently changing the agreed business model. Continue with unaffected remediation work.
>
> ## 3. Initial repository inspection
>
> Before implementation:
>
> - Inspect the current Git status and working tree.
> - Preserve all existing user changes.
> - Inspect the actual repository rather than relying exclusively on the previous review snapshot.
> - Review all existing migrations, queries, views, generated files, integration tests, configuration and supporting scripts.
> - Establish the current architecture and dependency relationships.
> - Check whether any findings have already been addressed.
> - Record the baseline verification results where practical.
> - Map every review finding, R01 through R15, to its required remediation, verification or documented deferral.
>
> Do not repeat changes that have already been implemented correctly.
>
> Do not discard, overwrite or revert unrelated user changes.
>
> ## 4. Non-negotiable architectural constraints
>
> Preserve the following approved architecture:
>
> - React and TypeScript frontend.
> - Go modular monolith backend.
> - Independent frontend and backend applications.
> - PostgreSQL 18.
> - Goose SQL migrations.
> - pgx and pgxpool.
> - sqlc-generated typed data access.
> - Exactly 25 agreed application tables.
> - Ten existing PostgreSQL enum types.
> - Seven logical migration groups.
> - Four existing ordinary SQL views and their required read and audit semantics.
> - Four homepage section types.
> - Existing domain boundaries and business rules.
> - Existing frontend foundation and design tokens.
> - Existing Oxc tooling and frontend architecture conventions.
>
> Do not introduce:
>
> - New business entities.
> - ORM.
> - Redis.
> - Elasticsearch.
> - Microservices.
> - Generic repository frameworks.
> - Dependency injection containers.
> - Event Sourcing.
> - Saga Pattern.
> - Generic database trigger frameworks.
> - Unnecessary dependencies.
> - GitHub Actions or CI/CD workflows.
> - HTTP health or readiness endpoints.
>
> The previously removed health functionality must remain removed.
>
> PostgreSQL container health checks used for infrastructure orchestration are independent of the retired HTTP health endpoints and may remain.
>
> ## 5. R01 — Operational database safety
>
> Address the operational safety findings identified in the code review.
>
> Review all database entry points, including:
>
> - Development seed execution.
> - Integration test setup.
> - Seed replay verification.
> - Performance fixture generation.
> - SQL diagnostics that modify database state.
> - Destructive migration verification.
> - Database reset instructions.
>
> Implement a coherent, fail-closed development and testing mechanism.
>
> Requirements:
>
> - Require explicit opt-in for database-mutating development operations.
> - Verify the actual connected database identity before any seed or diagnostic write.
> - Restrict execution to explicitly authorized disposable development/test databases.
> - Do not rely solely on an environment variable or a database-name suffix.
> - Use dedicated development/test credentials and appropriate database privileges.
> - Reject missing, ambiguous or incorrect configuration.
> - Ensure directly invoked SQL scripts cannot accidentally bypass the intended safety checks.
> - Keep production and deliberate deployment/demo provisioning separate.
> - Never automatically run destructive operations at application startup.
> - Avoid duplicate safety implementations where one cohesive mechanism is sufficient.
>
> Do not expose database connection strings, passwords or credentials in terminal output, logs, process arguments, generated reports or AI transcripts.
>
> Review the previously reported credential exposure during tooling diagnostics. Ensure the corresponding execution paths cannot reproduce the exposure. If the original cause cannot be established, document that limitation.
>
> Add negative tests demonstrating that seed and write-verification operations refuse an unauthorized database target.
>
> Do not test this by targeting an actual production or shared database.
>
> ## 6. R03 and R09 — Database infrastructure organization
>
> Consolidate the general-purpose database infrastructure into one coherent location.
>
> The approved target structure is:
>
> ```text
> backend/
> ├── cmd/
> │   └── server/
> ├── db/
> │   ├── migrations/
> │   ├── queries/
> │   ├── seeds/
> │   └── verification/
> ├── internal/
> │   ├── platform/
> │   │   ├── config/
> │   │   ├── database/
> │   │   │   ├── pool.go
> │   │   │   ├── transaction.go
> │   │   │   ├── dbgen/
> │   │   │   │   ├── db.go
> │   │   │   │   ├── models.go
> │   │   │   │   └── *.sql.go
> │   │   │   └── relevant database tests
> │   │   └── httpserver/
> │   └── modules/
> │       └── future business modules
> └── sqlc.yaml
> ```
>
> The structure illustrates ownership and package boundaries. Do not create empty future module directories.
>
> Move relevant database responsibilities from `internal/storage/` into `internal/platform/database/`.
>
> Update all affected:
>
> - Package declarations.
> - Go imports.
> - sqlc output configuration.
> - Generated files.
> - Tests.
> - Build and verification commands.
> - Documentation.
> - Architecture descriptions.
> - File references.
>
> Remove obsolete infrastructure files and directories after verifying that no references remain.
>
> Do not retain two competing database packages or transaction mechanisms.
>
> Preserve SQL source files under `backend/db/`. Keep named SQL query files organized according to their respective business responsibilities.
>
> Do not unnecessarily move unrelated configuration or HTTP infrastructure.
>
> ## 7. Composition root and dependency injection
>
> Review `backend/cmd/server/` and its database initialization flow.
>
> Prepare a clear composition root responsible for:
>
> - Loading validated configuration.
> - Initializing technical dependencies.
> - Creating the database connection pool when configured.
> - Managing dependency lifecycles.
> - Constructing the HTTP application.
> - Performing graceful shutdown.
>
> Use explicit dependency injection.
>
> Do not introduce global mutable database instances, singleton repositories, service locators or dependency injection frameworks.
>
> Preserve the current independent HTTP-shell behavior while there are no database-backed HTTP routes.
>
> Do not require DATABASE_URL solely to start the existing empty HTTP shell.
>
> However, document and enforce the architectural rule that future database-backed application modes and routes must receive valid database dependencies and must never operate with silently missing database connections.
>
> Do not pass unused dependencies into the router merely to demonstrate dependency injection.
>
> Complete actual repository, application service and handler wiring when the first database-backed business feature is implemented.
>
> ## 8. R04 and R08 — sqlc configuration and generated code
>
> Review the existing `backend/sqlc.yaml` and the actual generated output.
>
> Keep a single generated package named `dbgen`.
>
> Move its output to:
>
> `internal/platform/database/dbgen`
>
> Preserve:
>
> - PostgreSQL as the SQL engine.
> - Goose migrations as the authoritative schema source.
> - pgx/v5 integration.
> - Parameterized named SQL queries.
> - `emit_empty_slices: true`.
>
> Configure Go initialisms:
>
> ```yaml
> initialisms:
>   - id
>   - url
>   - sku
>   - csrf
> ```
>
> Ensure applicable generated identifiers follow Go naming conventions:
>
> - `ImageURL`
> - `LogoURL`
> - `IconURL`
> - `SKU`
> - `CSRFTokenHash`
> - `ID`
>
> Evaluate the following generator settings with the pinned sqlc version:
>
> ```yaml
> omit_unused_structs: true
> emit_pointers_for_null_types: true
> ```
>
> Use the following configuration as the initial candidate:
>
> ```yaml
> version: "2"
>
> sql:
>   - engine: postgresql
>     schema: db/migrations
>     queries: db/queries
>
>     gen:
>       go:
>         package: dbgen
>         out: internal/platform/database/dbgen
>         sql_package: pgx/v5
>         emit_empty_slices: true
>         omit_unused_structs: true
>         emit_pointers_for_null_types: true
>
>         initialisms:
>           - id
>           - url
>           - sku
>           - csrf
> ```
>
> Validate the configuration and inspect the actual generated code.
>
> Retain optional generation settings only when they provide a clear benefit without breaking nullability semantics, type safety or required queries.
>
> Do not assume that pointer emission converts every PostgreSQL-specific type into a native Go pointer.
>
> Do not introduce global type overrides or additional UUID dependencies solely for cosmetic reasons.
>
> ### 8.1. Resolve VariantKey typing
>
> Investigate `catalog_variant_facts` and the generated `CatalogVariantFact.VariantKey` field.
>
> The current generated representation uses:
>
> ```go
> VariantKey interface{}
> ```
>
> Resolve the underlying type inference problem.
>
> Prefer explicit SQL typing of the relevant CASE expression or view output.
>
> For example, evaluate an explicit `text` cast.
>
> If SQL typing does not resolve the problem, evaluate a narrowly scoped sqlc override.
>
> Verify:
>
> - The actual PostgreSQL column type.
> - The intended nullability.
> - The generated Go representation.
> - Correct behavior across every supported product type.
> - Successful regeneration.
>
> Removing an unused generated structure is not sufficient justification for leaving an unresolved SQL typing problem.
>
> Replacing `interface{}` with `any` is not a valid solution.
>
> ### 8.2. OrderNumber representation
>
> Investigate the generated nullable representation of `OrderNumber`.
>
> The database identity column must be non-nullable.
>
> Verify the actual database definition and sqlc inference.
>
> If the model remains generated, prefer an accurate non-nullable Go representation through explicit schema metadata or a narrowly scoped override.
>
> Do not change valid database semantics solely to improve generated code appearance.
>
> ### 8.3. Generated code policy
>
> Never manually modify generated Go files.
>
> All changes must originate from:
>
> - SQL migrations.
> - SQL views.
> - Named queries.
> - sqlc configuration.
> - Justified type overrides.
>
> Regenerate the entire affected package.
>
> Verify that repeated generation produces identical output.
>
> The 150-line limit does not apply to generated code. Do not artificially split or post-process generated files.
>
> ## 9. Persistence, domain and transport boundaries
>
> Establish and document the following architectural dependency rules before business module implementation begins.
>
> ### Persistence layer
>
> Generated database models and pgx-specific types belong to infrastructure.
>
> They may represent PostgreSQL tables, views and query results.
>
> ### Domain and application layers
>
> Domain entities and application models must remain independent of generated persistence models and PostgreSQL-specific implementation details.
>
> Use native Go types and meaningful domain value objects where appropriate.
>
> Do not import `dbgen`, `pgtype`, `pgxpool` or concrete database infrastructure into domain or application packages.
>
> Application services own business transaction boundaries through appropriate consumer-owned abstractions. Infrastructure provides their implementations.
>
> ### Transport layer
>
> HTTP handlers and API DTOs must not directly expose or serialize persistence models.
>
> Public API contracts must remain independent of database implementation details.
>
> Pay particular attention to:
>
> - Password hashes.
> - Session token hashes.
> - CSRF token hashes.
> - Digital activation key values.
> - Internal idempotency records.
>
> Map persistence results at appropriate infrastructure adapter boundaries.
>
> Create domain models, DTOs and mappers incrementally when real use cases require them.
>
> Do not create 25 handwritten structures merely to duplicate generated database models.
>
> Do not introduce speculative repositories or application services during this task.
>
> ## 10. R02 — SQL views and actual query performance
>
> Review the following SQL views:
>
> - `catalog_variant_facts`
> - `catalog_visible_items`
> - `catalog_visible_products`
> - `marketplace_offer_availability`
>
> Preserve centralized eligibility and availability semantics.
>
> Investigate the actual performance of nested joins, semantic variant duplicate checks, visibility filters and available-key aggregation.
>
> Do not assume that existing index usage proves the efficiency of the complete query path.
>
> ### 10.1. Representative performance fixture
>
> Replace or extend the existing performance fixture so that it contains a realistically distributed dataset.
>
> Include:
>
> - Published and valid catalog items.
> - Published product variants.
> - Required specialized details.
> - Required cover images.
> - Multiple active sellers.
> - Multiple offers per product.
> - Different offer prices.
> - Available, sold and invalid keys.
> - Out-of-stock offers.
> - Inactive sellers and offers.
> - A reasonable distribution of stock across offers.
>
> Do not use a dataset consisting predominantly of DRAFT products and INVALID keys to establish the performance of published catalog eligibility.
>
> Use a protected disposable database.
>
> Record the actual fixture size and distribution.
>
> ### 10.2. Execution plan verification
>
> Run `EXPLAIN (ANALYZE, BUFFERS)` for representative queries, including:
>
> - Visible catalog item retrieval.
> - Visible product retrieval.
> - Product name search.
> - Catalog item name search.
> - Seller offer retrieval.
> - Available-key lookup.
> - Eligible offer stock lookup.
> - Minimum purchasable offer price.
> - Representative batched catalog reads using the shared eligibility logic.
>
> Capture meaningful execution plans before and after any SQL optimization.
>
> Evaluate:
>
> - Execution time.
> - Actual versus estimated row counts.
> - Join strategies.
> - Repeated subqueries.
> - Nested-loop behavior.
> - Index usage.
> - Buffer reads and hits.
> - Potential scaling problems.
>
> Run appropriate statistics collection for the disposable fixture.
>
> Do not force index usage merely to demonstrate that an index exists.
>
> Do not claim a performance improvement without measured evidence.
>
> ### 10.3. Optimization policy
>
> Keep the existing views if their measured performance is acceptable.
>
> If optimization is necessary:
>
> - Preserve existing business semantics.
> - Avoid duplicated eligibility logic.
> - Avoid denormalized inventory counters.
> - Avoid stored calculated product prices.
> - Avoid premature caching.
> - Avoid materialized views without demonstrated need.
> - Avoid speculative background processing.
>
> Maintain the existing seven logical migration groups if corrections can safely be incorporated before the schema is released.
>
> Do not silently edit migration history already applied to shared or deployed databases. If an additive migration is necessary, document the reason and obtain approval before changing the agreed migration strategy.
>
> Never reset an existing database merely to accommodate a source-level migration change.
>
> ## 11. R05 — Transaction infrastructure and verification
>
> Preserve the existing transaction executor where its implementation is already correct.
>
> Relocate it into the consolidated database infrastructure package.
>
> Review:
>
> - Context propagation.
> - Transaction acquisition timeout.
> - Query execution timeout.
> - Commit behavior.
> - Rollback behavior.
> - Callback error propagation.
> - Cleanup after context cancellation.
> - Cleanup after deadline expiration.
> - Cleanup after panic.
> - Connection release.
>
> Expand integration tests beyond the existing single-connection and temporary-table scenarios.
>
> Use a protected disposable database, a persistent test fixture and independent PostgreSQL connections.
>
> Verify that:
>
> 1. Committed changes are visible from another connection.
> 2. Uncommitted changes are not visible to independent transactions under the expected isolation semantics.
> 3. Callback errors roll back all changes.
> 4. Context cancellation rolls back incomplete work.
> 5. Deadline expiration releases transaction resources.
> 6. Panic cleanup rolls back the transaction while preserving expected panic propagation.
> 7. Pool acquisition respects configured deadlines.
> 8. Failed operations do not leak connections or open transactions.
> 9. The shared executor works correctly with sqlc-generated queries.
>
> Use deterministic synchronization rather than arbitrary sleeps where practical.
>
> Do not implement complete checkout transactions, payment processing or inventory allocation during this task.
>
> Full checkout concurrency remains part of its designated implementation milestone.
>
> ## 12. R07 — Database privileges and credential protection
>
> Review:
>
> - `backend/db/runtime_grants.sql`
> - Database role setup.
> - Migration-owner privileges.
> - Runtime privileges.
> - Development database configuration.
> - Integration testing credentials.
> - Diagnostic commands.
> - Application configuration errors.
>
> Preserve separation between migration ownership and application runtime access where practical.
>
> Use a dedicated non-owner runtime role for privilege verification.
>
> Verify all six current typed queries using the restricted runtime role.
>
> Add negative privilege tests demonstrating that the role cannot:
>
> - Read raw digital activation key values.
> - Read password hashes.
> - Read session or CSRF token hashes.
> - Perform unauthorized INSERT operations.
> - Perform unauthorized UPDATE operations.
> - Perform unauthorized DELETE operations.
> - Create or alter application schema objects without permission.
>
> Check effective privileges rather than assuming that executing GRANT statements removes previously inherited or existing permissions.
>
> Do not claim that a role is restricted if it inherits broader privileges through other roles or public grants.
>
> Do not revoke privileges from unrelated roles or databases.
>
> Document:
>
> - Required role prerequisites.
> - Migration-owner responsibilities.
> - Runtime permissions.
> - Development-only owner convenience.
> - Hosting-provider restrictions where applicable.
> - Future incremental privilege requirements.
>
> Ensure no credentials appear in captured verification output.
>
> ## 13. R10 — Integrity audit and query coverage
>
> Review the existing cross-table integrity audit and its integration tests.
>
> Expand targeted scenarios to cover the gaps described in the code review.
>
> Include:
>
> - Incompatible item-level game details.
> - Missing required GAME details.
> - Valid DLC optional details.
> - Semantic variant uniqueness.
> - Canonical subscription durations.
> - Invalid banner target routes.
> - Unrecognized homepage title keys.
> - Required cover image consistency.
> - Inactive offer behavior.
> - Inactive seller behavior.
> - Out-of-stock offer behavior.
>
> Preserve existing tests for:
>
> - Cross-offer key allocation.
> - Duplicate key assignment.
> - Order quantity versus allocated key count.
> - Historical order totals.
> - Payment consistency.
> - Seed repeatability.
> - Historical purchase preservation.
>
> Test actual business behavior rather than artificially increasing test counts.
>
> Do not duplicate equivalent scenarios solely for branch coverage metrics.
>
> ## 14. R11 — SQL query semantics and naming
>
> Review all six existing named SQL queries.
>
> Ensure names accurately represent their semantics.
>
> Pay particular attention to:
>
> `GetOfferAvailableKeyCount`
>
> The existing query represents stock for an eligible offer, not an unrestricted raw inventory count.
>
> Either rename the query to make that distinction explicit or document its semantics unambiguously.
>
> Preserve the distinction between:
>
> - Eligible offer with positive stock.
> - Eligible offer with zero stock.
> - Inactive or nonvisible offer.
> - Nonexistent offer.
>
> Do not silently convert a missing row into zero inventory.
>
> For minimum purchasable price queries, a missing result represents an absent purchasable price, not a zero-price product.
>
> Document appropriate handling of these cases at future repository and application boundaries.
>
> Continue using shared SQL eligibility rules rather than duplicating business conditions across queries.
>
> Do not implement cart-specific unavailable-reason projections prematurely.
>
> ## 15. R13 — Automated architecture and engineering checks
>
> Introduce a lightweight local backend architecture checker consistent with the existing engineering conventions.
>
> Prefer native Go tooling and standard-library capabilities.
>
> Avoid additional dependencies unless demonstrably necessary.
>
> Provide one documented, reproducible command for running the checker.
>
> ### 15.1. Dependency boundaries
>
> The checker must detect prohibited dependencies from domain, application and transport packages into:
>
> - Generated database packages.
> - PostgreSQL-specific types.
> - pgxpool.
> - Concrete database infrastructure.
>
> Permit legitimate infrastructure adapters, composition-root wiring and justified test imports.
>
> Design the rules to support future business modules without requiring speculative module directories.
>
> ### 15.2. File size
>
> Enforce the existing maximum of 150 physical lines for applicable handwritten components, services, repositories, handlers and abstractions.
>
> Include imports, comments and blank lines.
>
> Preserve justified exceptions for:
>
> - Generated code.
> - SQL migrations.
> - Cohesive tests and fixtures.
> - Cohesive utilities where documented.
>
> Report exceptions explicitly.
>
> Do not make every file exempt merely because it is located in an infrastructure directory.
>
> Do not introduce meaningless fragmentation or dense formatting to satisfy the limit.
>
> ### 15.3. Go engineering conventions
>
> Review all affected handwritten Go files for:
>
> - Idiomatic naming.
> - Correct initialisms.
> - Explicit constructors where appropriate.
> - Narrow consumer-owned interfaces.
> - Context propagation.
> - Meaningful error wrapping.
> - Centralized configuration.
> - Consistent dependency direction.
> - Unnecessary abstractions.
> - Unused code.
> - Sensitive data exposure.
>
> Use automated checks where practical and manual review for conventions that cannot be reliably enforced automatically.
>
> ### 15.4. Frontend regression
>
> Preserve the existing frontend architecture checker and Oxc tooling.
>
> Review the identified gaps in the frontend checker.
>
> Add focused positive and negative fixtures or equivalent tests for relevant architecture rules where necessary.
>
> Do not rewrite the frontend foundation or introduce unrelated UI changes.
>
> Continue preserving:
>
> - FSD dependency direction.
> - Public slice APIs.
> - `@/` cross-slice imports.
> - Relative imports within slices.
> - Dedicated type files.
> - Centralized i18n.
> - Centralized API error handling.
> - CSS Modules and design tokens.
> - TanStack Query.
> - React StrictMode.
>
> ## 16. R06 and R12 — Documentation reconciliation
>
> Bring all active project documentation into agreement with the actual implementation and approved architecture.
>
> Review every affected file, including:
>
> - `AGENTS.md`
> - Root `README.md`
> - `backend/README.md`
> - `frontend/README.md`
> - `docs/DOMAIN_DESIGN_ROADMAP.md`
> - `docs/ARCHITECTURE.md`
> - `docs/DATABASE.md`
> - `docs/API.md`
> - `docs/DECISIONS.md`
> - `docs/ROADMAP.md`
> - `docs/TESTING.md`
> - `docs/ENGINEERING_STANDARDS.md`
> - `docs/IMPLEMENTATION_REPORT.md`
> - OpenAPI and error-code contracts where applicable.
>
> Remove obsolete active requirements for:
>
> - `/healthz`
> - `/readyz`
> - `/api/v1/health`
> - Related application health logic.
> - Retired frontend health integration.
> - Obsolete database package locations.
> - Superseded generation commands.
> - Unsafe or outdated database verification commands.
>
> Preserve truthful historical descriptions of previously implemented and subsequently removed functionality.
>
> Do not rewrite historical reports to imply that removed features never existed.
>
> Update all relevant documentation to describe:
>
> - Consolidated database infrastructure.
> - sqlc configuration.
> - Generated code policy.
> - Persistence boundaries.
> - Database operational safety.
> - Restricted-role verification.
> - Architecture checker.
> - Transaction verification.
> - Seed and performance fixture execution.
>
> Keep the review and refactoring plan documents as traceable historical inputs. Record their resolution in the implementation report rather than deleting the original findings.
>
> ### 16.1. AI transcript organization
>
> Reconcile existing Task 003 transcript naming with the convention in `AGENTS.md`:
>
> `<stage>_<order>_<description>.md`
>
> Use the existing transcript index to determine the correct order.
>
> For example:
>
> ```text
> 003_1_database-data-access-foundation.md
> 003_2_foundation-refactoring.md
> ```
>
> Update all affected links and `docs/ai-logs/README.md`.
>
> Preserve the complete original transcript content.
>
> Do not summarize or rewrite historical conversations.
>
> If a transcript is unavailable, document the gap and provide manual export instructions.
>
> ## 17. R14 and R15 — Explicitly deferred work
>
> Preserve the following findings as documented future requirements:
>
> ### R14 — Asset URL policy
>
> Before platform icons and seller logos are rendered in business features, define and apply a consistent safe asset path and URL policy.
>
> Do not introduce external image fetching or unrelated asset infrastructure during this task.
>
> ### R15 — Database version and historical lifecycle
>
> Preserve PostgreSQL 18 compatibility.
>
> Patch-level image or digest pinning is optional. Adopt it only if reproducibility benefits justify the maintenance implications.
>
> Document the exact PostgreSQL version used for verification.
>
> SOLD terminal transitions, immutable order history and complete checkout concurrency verification remain required in the relevant future business implementation milestones.
>
> Do not introduce generic database triggers as a substitute for application-level transaction and authorization logic.
>
> Do not mark deferred findings as implemented.
>
> ## 18. Full regression and acceptance verification
>
> After remediation, execute the complete applicable verification suite.
>
> ### Database verification
>
> Verify:
>
> - Clean migration application on a disposable database.
> - Exactly 25 agreed application tables.
> - Ten PostgreSQL enums.
> - Four required ordinary SQL views.
> - Seven logical migration groups.
> - Required PostgreSQL extensions.
> - Migration rollback and reapplication.
> - Existing database constraints.
> - Composite foreign keys.
> - Cross-table integrity audits.
> - Protected seed execution.
> - Repeated seed execution.
> - Historical purchase preservation.
> - Wrong-target refusal.
> - Restricted-role privileges.
> - Representative SQL execution plans.
>
> ### sqlc verification
>
> Run the pinned generator and compiler:
>
> ```text
> sqlc version
> sqlc generate
> sqlc compile
> ```
>
> Verify deterministic generated output.
>
> Ensure obsolete generated packages and references have been removed.
>
> ### Backend verification
>
> Run the applicable native Go checks:
>
> ```text
> gofmt -l cmd internal
> go vet ./...
> go test ./...
> go build ./...
> go test -race ./...
> ```
>
> Include any newly added handwritten tooling directories in formatting and verification.
>
> Run the new backend architecture checker.
>
> Run all PostgreSQL integration tests using the documented safe execution mechanism and the new package location.
>
> Verify independent backend startup, safe database connection failure handling and graceful shutdown.
>
> If race detection requires a compatible Linux or CGO-enabled environment, use one where available and document the actual execution result.
>
> ### Frontend verification
>
> Run:
>
> ```text
> npm run lint
> npm run format:check
> npm run typecheck
> npm run check:architecture
> npm run test
> npm run build
> ```
>
> Verify independent frontend startup.
>
> Confirm that no retired HTTP health endpoint or associated frontend functionality has been restored.
>
> Do not suppress failures or warnings to obtain passing results.
>
> Do not claim that checks passed unless they were actually executed successfully.
>
> ## 19. Mandatory implementation report
>
> Append a dedicated entry to:
>
> `docs/IMPLEMENTATION_REPORT.md`
>
> Title:
>
> `Task 003.1 — Foundation Refactoring & Architecture Alignment`
>
> The report must include:
>
> - Initial repository state.
> - Approved remediation scope.
> - Architecture before and after refactoring.
> - Final directory structure.
> - Files created, moved, modified and removed.
> - Final sqlc configuration.
> - Generated type changes.
> - Database safety mechanisms.
> - Transaction infrastructure changes.
> - Integration test improvements.
> - Effective database privilege verification.
> - Performance fixture characteristics.
> - Execution plans and measured results.
> - Architecture checker rules.
> - Documentation updates.
> - Dependency changes and justification, if any.
> - Exact verification commands.
> - Actual test results.
> - Known limitations.
> - Remaining technical debt.
> - Deferred work.
> - AI-assisted implementation details.
>
> Include a finding-by-finding resolution matrix covering R01–R15.
>
> Use the following columns:
>
> | Finding ID | Status | Changes | Verification Evidence | Remaining Limitations |
> |---|---|---|---|---|
>
> Allowed resolution statuses:
>
> - RESOLVED
> - ALREADY RESOLVED
> - PARTIALLY RESOLVED
> - DEFERRED
> - BLOCKED
>
> A finding is RESOLVED only when its required implementation and verification are complete.
>
> Preserve all previous implementation report entries.
>
> ## 20. Mandatory AI history
>
> Export the complete available native AI conversation for Task 003.1.
>
> Follow the transcript naming and formatting requirements in `AGENTS.md`.
>
> Include all available:
>
> - User instructions.
> - Assistant responses.
> - Planning decisions.
> - Implementation decisions.
> - Rejected alternatives.
> - Corrections.
> - Troubleshooting.
> - Verification results.
>
> Do not replace the transcript with a summary.
>
> Do not fabricate unavailable history.
>
> Do not include credentials, tokens, private connection strings or other sensitive values.
>
> Document any export limitation or required security redaction explicitly.
>
> ## 21. Execution order
>
> Execute the remediation incrementally:
>
> 1. Repository inspection and baseline verification.
> 2. Finding-by-finding implementation mapping.
> 3. Operational database safety.
> 4. Database infrastructure consolidation.
> 5. Composition-root review.
> 6. sqlc configuration and type corrections.
> 7. Generated package regeneration.
> 8. Persistence boundary and architecture checker implementation.
> 9. SQL query semantics review.
> 10. Representative performance fixture and execution plan verification.
> 11. Evidence-based SQL improvements where necessary.
> 12. Transaction integration test expansion.
> 13. Restricted-role and credential protection verification.
> 14. Integrity audit coverage expansion.
> 15. Documentation and transcript reconciliation.
> 16. Complete regression verification.
> 17. Final Git diff review.
> 18. Implementation report and AI transcript export.
>
> Verify each cohesive stage before proceeding to dependent work.
>
> Avoid unrelated changes and unnecessary refactoring.
>
> ## 22. Acceptance criteria
>
> Task 003.1 is complete only when:
>
> - All mandatory findings R01–R13 have been resolved and verified.
> - R14 and R15 are accurately documented as deferred or explicitly addressed.
> - Database infrastructure is consolidated.
> - Generated code is reproducible and correctly configured.
> - SQL typing issues are resolved.
> - Architecture boundaries are documented and locally enforceable.
> - Database-mutating verification operations are protected.
> - Representative eligibility and pricing queries have been measured.
> - Independent-connection transaction tests pass.
> - Restricted database privileges are verified.
> - Integrity audits and regression checks pass.
> - All active documentation is consistent with the actual implementation.
> - No removed functionality has been restored.
> - The implementation report includes actual verification evidence.
> - The available native AI history is preserved.
> - Remaining limitations are explicitly disclosed.
>
> If any mandatory acceptance criterion is blocked, report the task as incomplete or partially complete rather than silently weakening the criteria.
>
> ## 23. Final delivery
>
> At the end, provide a structured summary containing:
>
> 1. Completed remediation work.
> 2. Resolution status for every finding R01–R15.
> 3. Final architecture and directory structure.
> 4. Final sqlc configuration.
> 5. Database integrity and safety results.
> 6. Transaction and privilege verification results.
> 7. Performance measurements before and after changes.
> 8. Full regression results.
> 9. Documentation updates.
> 10. Remaining limitations and deferred work.
> 11. Current Git status.
>
> Do not create Git commits unless explicitly requested.
>
> Do not proceed to Task 004.
>
> Do not implement catalog, authentication, cart, checkout, homepage or other marketplace business functionality.
>
> Stop after Task 003.1 remediation and verification.
>
> The final acceptance decision will be made after an independent review of the resulting project files and verification evidence.

<!-- native-message:1214 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the attached task and both refactoring plans, then check the worktree and the Task 003 baseline before making changes.

<!-- native-message:1267 -->

## Assistant · progress

> [!IMPORTANT]
> The baseline Go tests and sqlc compile passed. I’ll build the database safety checks around a fresh disposable PostgreSQL instance and a server-side identity check. Then I’ll consolidate the Go database code and measure the existing views before deciding whether they need optimization.

<!-- native-message:1428 -->

## Assistant · progress

> [!IMPORTANT]
> The first representative benchmark found a bottleneck: the 24-product pricing batch took about 423 ms and repeated broad eligibility joins. I’ll tighten how the existing views are joined, then rerun the plans and eligibility tests to check the effect.

<!-- native-message:1603 -->

## Assistant · progress

> [!IMPORTANT]
> The protected database suite passed on Windows and under the Linux race detector. The final Windows run measured the same pricing batch at 47 ms, down from 423 ms in the baseline. I’ll record the plans, the point-query tradeoffs, and the verification evidence for all 15 findings.

<!-- native-message:1628 -->

## Assistant

> [!IMPORTANT]
> Task 003.1 is implemented and ready for independent review. **R01–R13 are resolved and verified. R14 and R15 remain deferred** for asset URL policy, optional PostgreSQL patch pinning, and checkout lifecycle guarantees. The [implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md) contains the full finding matrix and verification commands.
>
> ### What changed
>
> - Consolidated the pool, transaction executor, integration tests, and generated `dbgen` package under `backend/internal/platform/database/`. sqlc regeneration was byte-identical. The full-model probe confirmed nullable `VariantKey` as `*string` and non-null `OrderNumber` as `int64`.
> - Added a protected database runner. Seed, diagnostic, and rollback operations refused a migrated but unauthorized database, missing opt-in, or a mismatched identity marker. Authorized runs verified all **25 tables, ten enums, four views, and seven migration groups**, including purchase-preserving seed replay.
> - Verified all six typed reads with the restricted runtime role. Nine denial probes covered credentials, key values, writes, and schema changes. Independent-connection tests verified transaction visibility, rollback, cancellation, deadlines, panic propagation, and connection release.
>
> ### Performance and regression
>
> On the representative fixture, the 24-variant pricing batch went from **422.972 ms to 47.008 ms**, and shared buffer hits fell from **950,683 to 6,790**. Single-product offer and minimum-price reads took about 1–2 ms longer. These are local measurements.
>
> Go formatting, architecture checks, vet, tests, build, and the Linux race suite passed. Frontend lint, formatting, type checking, architecture checks, tests, and production build passed. Both apps started independently, the configured Go server shut down cleanly, and the retired HTTP health routes returned `404`.
>
> The [Task 003.1 transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/003_2_foundation-refactoring.md) includes the pasted task verbatim. Git shows **21 modified tracked files, 47 untracked files, and nothing staged**, including the pre-existing Task 003 work. No commit was created.
