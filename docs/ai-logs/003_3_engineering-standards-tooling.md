# Task 003.2 — Engineering Standards & Tooling Consolidation

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:1635 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: docs/TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md
>
> ## Open tabs:
> - TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md: docs/TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md
> - PROJECT_TREE.md: docs/PROJECT_TREE.md
> - REQUIREMENTS.md: docs/REQUIREMENTS.md
> - IMPLEMENTATION_REPORT.md: docs/IMPLEMENTATION_REPORT.md
> - 003_1_database-data-access-foundation.md: docs/ai-logs/003_1_database-data-access-foundation.md
> </external_ide_context>

<!-- native-message:1636 -->

## User

> [!TIP]
> # Task 003.2 — Engineering Standards & Tooling Consolidation
>
> The previous implementation and independent review of Task 003.1 are complete.
>
>
>
> All twelve additional engineering and tooling remediation findings, E01–E12, have been approved for implementation.
>
> ## Mandatory implementation plan
>
> Read and implement the following document in its entirety:
>
>
>
> Task 003.2 — Engineering Standards & Tooling Consolidation
>
>
>
> This document contains the authoritative scope, mandatory engineering conventions, concrete remediation requirements, architectural decisions, execution order, testing requirements and acceptance criteria for this task.
>
>
>
> Before making changes, read all prerequisite project documentation referenced in the plan and inspect the actual repository state.
>
> ## Primary objectives
>
> - Establish permanent Semantic Constants, Configuration and Source Ownership conventions across the entire project.
> - Update `AGENTS.md` and `docs/ENGINEERING_STANDARDS.md` so that these conventions remain mandatory for all subsequent implementation tasks.
> - Review existing handwritten source files and eliminate unjustified magic strings, magic numbers, hardcoded business values, machine-specific paths and inconsistent configuration ownership.
> - Consolidate database configuration validation and technical options.
> - Replace the existing PowerShell database verification orchestration with a small, cross-platform Go CLI using established native facilities and existing tools.
> - Separate persistent development database workflows from disposable integration and verification environments.
> - Preserve and strengthen all existing database safety guarantees.
> - Implement read-only schema drift verification without automatically modifying existing databases.
> - Improve objective architecture checks without creating an unnecessary custom lint framework.
> - Standardize SQL source ownership, protocol identifiers, logging attributes and diagnostic behavior.
> - Reconcile all affected source files, scripts, tests, configuration and documentation.
>
> ## Engineering expectations
>
> Prefer existing tools, standard-library capabilities, explicit dependencies and straightforward implementations.
>
>
>
> Do not create custom frameworks, global constants dumping grounds, unnecessary abstractions or speculative packages.
>
>
>
> Do not mechanically extract every literal into a constant. Apply the semantic rules and justified exceptions defined in the implementation plan.
>
>
>
> Do not reintroduce PowerShell as a required execution environment.
>
>
>
> Do not weaken database authorization or destructive-operation safeguards to simplify implementation.
>
>
>
> Preserve the existing approved business model, database schema, sqlc architecture, measured SQL optimizations and frontend foundation.
>
> ## Verification and delivery
>
> Execute all applicable checks described in the implementation plan.
>
>
>
> Provide a finding-by-finding resolution matrix for E01–E12, including actual implementation evidence, verification results and remaining limitations.
>
>
>
> Update `docs/IMPLEMENTATION_REPORT.md` with a dedicated Task 003.2 entry.
>
>
>
> Export the complete available native AI conversation according to the existing transcript conventions and update the transcript index.
>
>
>
> Do not claim successful verification for checks that were not executed.
>
>
>
> Do not modify or reset an existing user database without explicit authorization.
>
>
>
> Do not create Git commits.
>
>
>
> Stop after Task 003.2 implementation and verification.
>
>
>
> Do not proceed to Task 004 or introduce new marketplace business functionality.
>
>
>
> The final acceptance decision will be made after independent review of the resulting project files.
>

<!-- native-message:1639 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the Task 003.2 plan and its prerequisites, then inspect the current tooling and worktree before editing. I’ll use fresh databases for verification and keep existing user databases out of the workflow.

<!-- native-message:1670 -->

## Assistant · progress

> [!IMPORTANT]
> The two existing PostgreSQL containers are from earlier work. I’ll leave their data untouched. The new CLI will keep development seeding separate from disposable verification, and schema comparison will use a read-only transaction on its target.

<!-- native-message:1740 -->

## Assistant · progress

> [!IMPORTANT]
> The runtime now uses one database settings validator for both environment loading and direct pool construction. The new CLI and separate development guard are in place. I’ll test the refusal paths as well as successful enrollment and seeding against fresh PostgreSQL containers.

<!-- native-message:1921 -->

## Assistant · progress

> [!IMPORTANT]
> The PostgreSQL suite passed after I corrected how the CLI encodes connection options. Drift comparison also matched 572 fingerprints and detected an added column with the same Goose version. The restart test exposed that Docker can reassign an ephemeral host port, so the CLI now reads the port again before reconnecting.

<!-- native-message:2168 -->

## Assistant · progress

> [!IMPORTANT]
> The explicit CLI commands worked against a fresh Compose database. PostgreSQL preserved two orders and 17 keys across restart, and schema-check returned the expected exit codes for a match and same-version drift. Vite found your existing dev process, so I’ll run the independent frontend smoke check from a temporary copy.

<!-- native-message:2254 -->

## Assistant · progress

> [!IMPORTANT]
> The startup smoke checks passed on Windows and Linux. The configured Go server shut down cleanly on SIGTERM, and Vite served the shell and fixture image from the isolated copy. A forced Goose failure also withheld the connection URL and removed the resources created for that run. I’m finishing the regression reruns and reviewer report.

<!-- native-message:2329 -->

## Assistant

> [!IMPORTANT]
> Implemented Task 003.2. The Go `dbverify` CLI replaces both PowerShell scripts and separates forward migrations, persistent development seeding, disposable verification, and read-only schema comparison. The semantic constants and source ownership rules are now mandatory in `AGENTS.md` and the engineering standards.
>
> **Verification passed.** Windows verification and the Linux race suite confirmed PostgreSQL 18.7, all 25 application tables, 10 enums, four views, seven migration groups, restricted-role access, rollback and reapply, and purchase preservation after restart and reseeding. Go and frontend checks passed, both apps started independently, and sqlc regeneration was byte-for-byte identical.
>
> **E07 is the remaining partial finding.** Schema comparison matched 572 fingerprints and detected drift with the same Goose migration version. Drift in a pre-existing user database remains unverified because no such database was explicitly selected for inspection. Enrollment is limited to fresh, empty local databases.
>
> The [engineering report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md) includes the E01–E12 matrix, exact commands, and measured query plans. The [native AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/003_3_engineering-standards-tooling.md) is indexed.
>
> Branch `DEV` has 24 modified tracked files and 77 untracked files, including earlier foundation work. Zero changes are staged, and zero commits were created.
