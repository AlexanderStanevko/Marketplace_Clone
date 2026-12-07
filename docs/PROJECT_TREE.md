# Project Structure

```text
Marketplace_Eneba/
├── .env.example
├── .gitignore
├── .vscode/
│   ├── extensions.json
│   └── settings.json
├── AGENTS.md
├── backend/
│   ├── .env.example
│   ├── cmd/
│   │   ├── archcheck/
│   │   │   ├── main_test.go
│   │   │   ├── main.go
│   │   │   └── rules.go
│   │   ├── dbverify/
│   │   │   └── main.go
│   │   └── server/
│   │       ├── main.go
│   │       ├── serve_test.go
│   │       └── serve.go
│   ├── db/
│   │   ├── audit.sql
│   │   ├── migrations/
│   │   │   ├── 001_reference.sql
│   │   │   ├── 002_catalog.sql
│   │   │   ├── 003_marketplace_inventory.sql
│   │   │   ├── 004_identity.sql
│   │   │   ├── 005_cart.sql
│   │   │   ├── 006_orders_payments_idempotency.sql
│   │   │   └── 007_homepage.sql
│   │   ├── queries/
│   │   │   ├── catalog.sql
│   │   │   └── marketplace.sql
│   │   ├── runtime_grants.sql
│   │   ├── safety/
│   │   │   ├── assertion_development.sql
│   │   │   ├── assertion.sql
│   │   │   ├── bootstrap_development_test.sql
│   │   │   ├── bootstrap_disposable.sql
│   │   │   ├── development_identity.sql
│   │   │   └── seed_disposable.sql
│   │   ├── seeds/
│   │   │   ├── catalog.sql
│   │   │   ├── clock.sql
│   │   │   ├── commerce.sql
│   │   │   ├── development.sql
│   │   │   ├── disposable.sql
│   │   │   ├── fixture.sql
│   │   │   └── homepage.sql
│   │   └── verification/
│   │       ├── development_purchase.sql
│   │       ├── development_snapshot.sql
│   │       ├── explain.sql
│   │       ├── performance_fixture.sql
│   │       ├── schema_expectations.sql
│   │       ├── schema_manifest.sql
│   │       └── seed_replay.sql
│   ├── go.mod
│   ├── go.sum
│   ├── internal/
│   │   ├── platform/
│   │   │   ├── config/
│   │   │   │   ├── config_test.go
│   │   │   │   ├── config.go
│   │   │   │   └── database.go
│   │   │   ├── database/
│   │   │   │   ├── audit_integration_test.go
│   │   │   │   ├── catalog_integration_test.go
│   │   │   │   ├── constraints_integration_test.go
│   │   │   │   ├── dbgen/
│   │   │   │   │   ├── catalog.sql.go
│   │   │   │   │   ├── db.go
│   │   │   │   │   ├── marketplace.sql.go
│   │   │   │   │   └── models.go
│   │   │   │   ├── policy_test.go
│   │   │   │   ├── pool_test.go
│   │   │   │   ├── pool.go
│   │   │   │   ├── postgres_integration_test.go
│   │   │   │   ├── roles_integration_test.go
│   │   │   │   ├── transaction_integration_test.go
│   │   │   │   └── transaction.go
│   │   │   └── httpserver/
│   │   │       ├── errors_test.go
│   │   │       ├── errors.go
│   │   │       ├── response.go
│   │   │       ├── router_test.go
│   │   │       └── router.go
│   │   └── tooling/
│   │       ├── dbverify/
│   │       │   ├── cli.go
│   │       │   ├── development.go
│   │       │   ├── diagnostics.go
│   │       │   ├── docker.go
│   │       │   ├── process_test.go
│   │       │   ├── process.go
│   │       │   ├── schema.go
│   │       │   ├── scratch.go
│   │       │   ├── target_test.go
│   │       │   ├── target.go
│   │       │   ├── verify_development.go
│   │       │   └── verify.go
│   │       └── projectroot/
│   │           ├── root_test.go
│   │           └── root.go
│   ├── README.md
│   └── sqlc.yaml
├── compose.yaml
├── contracts/
│   ├── error-codes.json
│   └── openapi.yaml
├── docs/
│   ├── ai-logs/
│   │   ├── 001_1_project-foundation.md
│   │   ├── 001_2_remove-health-check.md
│   │   ├── 001_3_go-module-origin.md
│   │   ├── 001_4_format-ai-logs.md
│   │   ├── 003_1_database-data-access-foundation.md
│   │   ├── 003_2_foundation-refactoring.md
│   │   ├── 003_3_engineering-standards-tooling.md
│   │   ├── 004_1_frontend-ui-foundation.md
│   │   └── README.md
│   ├── API.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── DECISIONS.md
│   ├── DESIGN_SYSTEM.md
│   ├── DOMAIN_DESIGN_ROADMAP.md
│   ├── ENGINEERING_STANDARDS.md
│   ├── IMPLEMENTATION_REPORT.md
│   ├── PROJECT_TREE.md
│   ├── REQUIREMENTS.md
│   ├── ROADMAP.md
│   ├── screenshots/
│   │   └── task-004/
│   │       ├── marketplace-1440.png
│   │       ├── marketplace-1920.png
│   │       ├── marketplace-390.png
│   │       ├── marketplace-768.png
│   │       └── README.md
│   ├── TASK_003_2_ENGINEERING_STANDARDS_TOOLING_PLAN.md
│   ├── TASK_003_CODE_REVIEW.md
│   ├── TASK_003_REFACTORING_PLAN.md
│   ├── TESTING.md
│   ├── VISUAL_AUDIT.md
│   └── visual-evidence.json
├── frontend/
│   ├── .env.example
│   ├── .oxfmtrc.json
│   ├── .oxlintrc.json
│   ├── index.html
│   ├── package-lock.json
│   ├── package.json
│   ├── public/
│   │   ├── favicon.png
│   │   └── images/
│   │       └── demo-placeholder.png
│   ├── README.md
│   ├── scripts/
│   │   ├── check-architecture.mjs
│   │   ├── ts-architecture-syntax.fixtures.mjs
│   │   └── ts-architecture-syntax.mjs
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.tsx
│   │   │   ├── index.ts
│   │   │   ├── layout/
│   │   │   │   ├── MarketplaceLayout.module.css
│   │   │   │   └── MarketplaceLayout.tsx
│   │   │   ├── query/
│   │   │   │   └── query-client.ts
│   │   │   └── router/
│   │   │       ├── AppRoutes.test.tsx
│   │   │       ├── AppRoutes.tsx
│   │   │       └── routes.ts
│   │   ├── main.tsx
│   │   ├── pages/
│   │   │   ├── marketplace/
│   │   │   │   ├── ControllerArt.module.css
│   │   │   │   ├── ControllerArt.tsx
│   │   │   │   ├── index.ts
│   │   │   │   ├── MarketplacePage.module.css
│   │   │   │   └── MarketplacePage.tsx
│   │   │   └── not-found/
│   │   │       ├── index.ts
│   │   │       ├── NotFoundPage.module.css
│   │   │       ├── NotFoundPage.tsx
│   │   │       └── NotFoundPage.types.ts
│   │   ├── shared/
│   │   │   ├── api/
│   │   │   │   ├── api-error.test.ts
│   │   │   │   ├── api-error.ts
│   │   │   │   ├── api-error.types.ts
│   │   │   │   ├── error-codes.ts
│   │   │   │   ├── http-client.ts
│   │   │   │   └── index.ts
│   │   │   ├── config/
│   │   │   │   ├── http-config.ts
│   │   │   │   └── index.ts
│   │   │   ├── i18n/
│   │   │   │   ├── api-error-key.ts
│   │   │   │   ├── i18n.config.ts
│   │   │   │   ├── i18n.ts
│   │   │   │   ├── i18next.d.ts
│   │   │   │   ├── index.ts
│   │   │   │   └── locales/
│   │   │   │       └── en/
│   │   │   │           ├── common.ts
│   │   │   │           ├── errors.ts
│   │   │   │           ├── index.ts
│   │   │   │           └── shell.ts
│   │   │   ├── styles/
│   │   │   │   ├── base.css
│   │   │   │   ├── fonts.css
│   │   │   │   ├── index.css
│   │   │   │   ├── reset.css
│   │   │   │   ├── themes/
│   │   │   │   │   └── eneba.css
│   │   │   │   └── tokens/
│   │   │   │       ├── borders.css
│   │   │   │       ├── layout.css
│   │   │   │       ├── motion.css
│   │   │   │       ├── palette.css
│   │   │   │       ├── sizing.css
│   │   │   │       ├── spacing.css
│   │   │   │       └── typography.css
│   │   │   └── ui/
│   │   │       ├── button/
│   │   │       │   ├── Button.module.css
│   │   │       │   ├── Button.tsx
│   │   │       │   └── Button.types.ts
│   │   │       ├── container/
│   │   │       │   ├── Container.module.css
│   │   │       │   ├── Container.tsx
│   │   │       │   └── Container.types.ts
│   │   │       ├── icon-button/
│   │   │       │   ├── IconButton.module.css
│   │   │       │   ├── IconButton.tsx
│   │   │       │   └── IconButton.types.ts
│   │   │       ├── index.ts
│   │   │       ├── input/
│   │   │       │   ├── Input.module.css
│   │   │       │   ├── Input.tsx
│   │   │       │   └── Input.types.ts
│   │   │       └── ui.test.tsx
│   │   └── widgets/
│   │       ├── marketplace-footer/
│   │       │   ├── index.ts
│   │       │   ├── MarketplaceFooter.module.css
│   │       │   ├── MarketplaceFooter.tsx
│   │       │   └── MarketplaceFooter.types.ts
│   │       └── marketplace-header/
│   │           ├── HeaderIcons.module.css
│   │           ├── index.ts
│   │           ├── MarketplaceHeader.module.css
│   │           ├── MarketplaceHeader.tsx
│   │           └── MarketplaceHeader.types.ts
│   ├── tsconfig.json
│   └── vite.config.ts
└── README.md
```
