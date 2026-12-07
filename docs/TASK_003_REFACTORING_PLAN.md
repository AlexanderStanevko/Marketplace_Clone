# Task 003.1 — Foundation Refactoring Plan

Status: proposed for user approval; no project source changed by review.

## Goal

Resolve verified weaknesses before implementing business modules. Preserve approved 25-table model, seven migration groups, four section types, Goose/pgx/sqlc stack, no HTTP health endpoints, existing frontend and business scope.

## A. Must address before accepting foundation

1. **R01 — Operational safety.** Introduce a documented fail-closed dev/test runner, explicit confirmation/configuration and actual disposable database identity check before seeds and write diagnostics. No destructive commands against shared data. Test refusal on incorrect target. Avoid credential exposure; separate deliberate demo provisioning.
2. **R04/R08 — Generator cleanup.** Update sqlc configuration for ID/URL/SKU/CSRF. Test `omit_unused_structs: true` and `emit_pointers_for_null_types: true` with the pinned generator. Keep only changes with clear benefits. Resolve `VariantKey` typing at SQL/override level, verify actual column type. If retained, make `OrderNumber` nonnullable in generated Go representation. Regenerate; no hand edits. Keep single generated package.
3. **R02 — Actual query performance.** Construct disposable published valid catalog with covers, realistic seller/offer/stock distributions. Run EXPLAIN (ANALYZE, BUFFERS) for the actual shared eligibility/price queries before/after any changes. Keep views if plans are acceptable. Avoid speculative caching and duplicate availability rules.
4. **R05 — Transaction tests.** Verify transaction results with independent connections, persistent disposable fixture, callback error, cancellation, deadline and panic cleanup. Verify pool acquisition deadlines and no leaked transactions. Do not implement checkout yet.
5. **R06/R07 — Documentation and privileges.** Remove live roadmap references to retired health routes, update setup docs, test all six queries with restricted role plus denied access to keys/hashes/write/schema privileges. Clarify role prerequisites and local owner-only convenience. Verify diagnostics do not leak credentials.

## B. Convention cleanup to agree before implementation

- **R03/R09:** choose a single DB infrastructure root. Preferred layout: `internal/platform/database/{pool.go,transaction.go,dbgen/}` with module-specific infrastructure adapters later. Alternatively keep `internal/storage/` and consolidate there. Do not create two competing transaction mechanisms. Ensure explicit pool wiring in composition root before first DB-backed route, preserve current shell behavior until feature routes exist.
- **R10/R11:** expand focused audit/query coverage and clarify eligible-stock query naming. Preserve current no-row vs zero semantics and shared read eligibility. Avoid implementing cart/checkout workflows now.
- **R12/R13:** reconcile transcript name/index according to AGENTS.md; keep original text; enforce local Go architecture and line gate, with generated/test/migration exceptions. Keep current frontend foundation and add checker fixtures only as needed.

## C. Defer

Asset policy extension before rendering seller logos/platform icons; full lifecycle/ownership/authentication/checkout concurrency tests in their planned milestones. Patch-image pinning optional with explicit maintenance. No new domain entities, ORM, Redis, microservices, generic triggers, health endpoints or CI.

## Required acceptance evidence

- Clean migration/reapply on disposable database, 25 tables, ten enums, four views.
- Generation reproducibility and no untyped business result; typed queries run; no manual generated edits.
- Seed replay preserves completed purchases and cannot run accidentally on wrong target.
- Independent connection transaction tests, failure/cancellation cleanup; audit tests.
- Representative actual eligibility/offer/price query plans.
- Restricted-role read and negative privilege tests; no secrets in output.
- Existing Go and frontend checks; no health endpoints restored.
- Documentation, actual diff, updated implementation report and complete available native AI transcript.
- Stop after remediation. No commit without explicit request.

This is a proposed plan, not an instruction that has already been executed. Final choice of DB directory and nullable overrides should be reviewed before changes. No test results are asserted in this document.
