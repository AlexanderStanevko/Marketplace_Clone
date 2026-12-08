# Task 011 — Neon Demo Database Provisioning

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:9945 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: .env
>
> ## Active selection of the file:
> [REDACTED: sensitive environment selection]
> ## Open tabs:
> - .env: .env
> - homepage-api.ts: frontend/src/widgets/homepage-sections/homepage-api.ts
> - checkout.ts: frontend/src/shared/i18n/locales/en/checkout.ts
> - error-codes.ts: frontend/src/shared/api/error-codes.ts
> - api-error-key.ts: frontend/src/shared/i18n/api-error-key.ts
> </external_ide_context>

<!-- native-message:9947 -->

## User

> [!TIP]
> # Task 011 — Neon Demo Database Provisioning
>
> The remote Neon PostgreSQL 18 database is already provisioned:
>
> - Branch: production.
> - Database: marketplace.
> - Owner role: marketplace_owner.
> - Restricted runtime role: marketplace_runtime.
> - Migrations 001–015 successfully applied.
> - Runtime grants successfully applied.
> - Direct TLS connection verified.
>
> Prepare the remaining demo database seeding workflow.
>
>
>
> Requirements:
>
> - Reuse the existing SQL fixtures under backend/db/seeds/.
> - Introduce a minimal, explicitly authorized remote demo-seeding entry point.
> - Preserve all existing development and disposable database safeguards.
> - Validate the exact remote target, owner identity and migration version before writing.
> - Use one transaction and run the existing integrity audit before commit.
> - Preserve insert-only, idempotent seeding behavior.
> - Provide approximately 30 synthetic, non-redeemable digital keys per intentionally purchasable fixture offer.
> - Preserve intentionally sold-out and inactive offers.
> - Never restore SOLD keys or overwrite existing purchases.
> - Ensure homepage banners and Best Sellers fixture dates are appropriate for the initial public deployment.
> - Do not copy local users, sessions, carts or private purchase history.
> - Do not introduce additional dependencies, migration engines or unnecessary tooling.
> - Document the exact operator command in docs/DEPLOYMENT.md.
> - Use securely supplied owner credentials without logging or persisting them.
>
> Verify against a disposable database first.
>
>
>
> Do not execute the remote seed yourself. Provide the exact command for the user to run manually.
>
>
>
> Continue with the previously specified Render deployment preparation, including production Dockerfile and same-origin frontend serving.
>
>
>
> Preserve all existing engineering standards.
>

<!-- native-message:9952 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll review the existing fixture guards and Render deployment notes, then build and test the operator workflow against disposable PostgreSQL. The Neon seed will remain a manual step.

<!-- native-message:10108 -->

## Assistant · progress

> [!IMPORTANT]
> The production image builds. The seed test exposed two fixture offers tied to inactive catalog references, so I excluded them from launch stock. I’ll rerun the disposable verification and smoke-test the container’s same-origin routes.

<!-- native-message:10213 -->

## Assistant

> [!IMPORTANT]
> The Neon demo seed and Render production image are ready. **Neon and Render were left untouched.**
>
> After setting the owner URL using the masked PowerShell setup in the [deployment guide](D:/Projects/Internship/Marketplace_Eneba/docs/DEPLOYMENT.md:3), run this from `backend/`:
>
> ```powershell
> go run ./cmd/dbverify seed-neon-demo --confirm-neon-production --endpoint $neonEndpoint
> ```
>
> Disposable PostgreSQL 18.7 verification confirmed 30 synthetic keys per eligible offer across 19 offers. Rerunning the seed preserved sold keys and purchase history. The non-root Docker image passed same-origin browser tests for authentication and checkout.
>
> [Render setup](D:/Projects/Internship/Marketplace_Eneba/docs/DEPLOYMENT.md:38) · [Verification report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:702)
