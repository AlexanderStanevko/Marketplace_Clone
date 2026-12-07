# Task 005 — Catalog & Homepage Vertical Slice

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:2706 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/widgets/marketplace-header/MarketplaceHeader.tsx
>
> ## Open tabs:
> - MarketplaceHeader.tsx: frontend/src/widgets/marketplace-header/MarketplaceHeader.tsx
> - index.ts: frontend/src/widgets/marketplace-header/index.ts
> - HeaderIcons.module.css: frontend/src/widgets/marketplace-header/HeaderIcons.module.css
> - ui.test.tsx: frontend/src/shared/ui/ui.test.tsx
> - IconButton.types.ts: frontend/src/shared/ui/icon-button/IconButton.types.ts
> </external_ide_context>

<!-- native-message:2707 -->

## User

> [!TIP]
>
> # Files pasted by the user:
>
> ## "# Task 005 — Catalog & Homepage Vertical Slice ## 1. Objective Implement the fi…": C:\Users\DARDAWILL\.codex/attachments/3d975693-760d-46f5-9b09-21cd15d3f784/Pasted text.txt
>
> Pasted text contains the user's request.
>
> ## My request:
>
>

## User attachment · Pasted text.txt

> [!TIP]
> # Task 005 — Catalog & Homepage Vertical Slice
>
> ## 1. Objective
>
> Implement the first complete backend-driven marketplace vertical slice, connecting PostgreSQL, Go, REST API, TanStack Query and React.
>
> Tasks 001–004, including foundation remediation and minor UI rounding, are accepted.
>
> Preserve the existing Pixel Relay application shell, database foundation and all approved engineering conventions.
>
> Deliver a dynamic homepage and a browsable product catalog using actual database content.
>
> ## 2. Mandatory context
>
> Before implementation, read:
>
> - `AGENTS.md`
> - `README.md`
> - `backend/README.md`
> - `frontend/README.md`
> - `docs/REQUIREMENTS.md`
> - `docs/DOMAIN_DESIGN_ROADMAP.md`
> - `docs/DATABASE.md`
> - `docs/API.md`
> - `docs/ARCHITECTURE.md`
> - `docs/DESIGN_SYSTEM.md`
> - `docs/VISUAL_AUDIT.md`
> - `docs/ENGINEERING_STANDARDS.md`
> - `docs/DECISIONS.md`
> - `docs/ROADMAP.md`
> - `docs/TESTING.md`
> - `docs/IMPLEMENTATION_REPORT.md`
> - Existing OpenAPI and error-code contracts.
>
> Pay particular attention to Sections 5, 6, 11, 14 and 17.5 of the Domain Design Roadmap.
>
> Inspect the actual implementation, existing SQL views, generated queries, database configuration, frontend components, localization and architecture checks.
>
> Preserve existing user changes.
>
> Do not re-scaffold the project or reopen accepted foundation decisions.
>
> ## 3. Engineering standards
>
> All previously approved conventions remain mandatory:
>
> - SOLID where appropriate.
> - DRY, KISS and YAGNI.
> - Composition over inheritance.
> - Separation of concerns.
> - Single source of truth.
> - High cohesion and low coupling.
> - Explicit dependency injection.
> - Native-first implementation.
> - Semantic Constants, Configuration and Source Ownership.
> - Strict TypeScript.
> - Established Go package conventions.
> - FSD dependency boundaries.
> - Dedicated TypeScript type files.
> - Public slice APIs.
> - Relative imports within modules and `@/` imports across slice boundaries.
> - Centralized error handling and localization.
> - Maximum 150 physical lines for applicable handwritten files.
> - Documented and justified exceptions.
>
> Avoid magic strings, unexplained numbers, hardcoded machine-specific paths, duplicated business rules, unnecessary abstractions and speculative design patterns.
>
> Prefer existing proven tools over custom infrastructure.
>
> Do not expand the existing dbverify CLI or perform unrelated foundation refactoring.
>
> ## 4. Backend architecture
>
> Introduce the Catalog and Homepage modules within the existing Go modular monolith.
>
> Keep responsibilities appropriately separated:
>
> - Domain and application read models.
> - Application services.
> - Infrastructure adapters.
> - HTTP handlers and transport DTOs.
>
> Use narrow consumer-owned interfaces where justified by actual dependencies and testing requirements.
>
> Do not create generic repository frameworks or unnecessary layers.
>
> Wire the actual database-backed services and handlers through the existing composition root.
>
> Database-backed routes must receive valid initialized dependencies.
>
> Preserve the existing independent HTTP-shell behavior where applicable. If database-backed routes cannot operate because database configuration is absent, handle that condition explicitly and safely. Never panic or return fabricated marketplace data.
>
> Preserve graceful shutdown, bounded database operations and context propagation.
>
> Do not expose generated database structures directly through the public API.
>
> ## 5. Catalog read model
>
> Implement a reusable ProductSummary read model representing a sellable Product variant.
>
> The summary should expose the necessary public information:
>
> - Product ID and slug.
> - Catalog item identity.
> - Product name and type.
> - Cover image.
> - Platform.
> - Region.
> - Current minimum purchasable price.
> - Currency.
> - Optional comparable reference price.
> - Optional derived discount.
> - Current purchasable availability.
>
> Finalize and document the exact DTO contract before implementing its consumers.
>
> Use integer minor units for monetary values.
>
> Keep nullable values explicit.
>
> Do not represent unavailable prices as zero.
>
> Do not store calculated product prices, stock counts or discounts in additional database columns.
>
> Reuse the existing catalog visibility and marketplace availability rules.
>
> Exclude unpublished and otherwise ineligible products.
>
> Include valid published products without available stock in ordinary catalog results.
>
> Do not expose raw activation keys, credential hashes or other sensitive persistence fields.
>
> ## 6. Catalog API
>
> Implement:
>
> `GET /api/v1/products`
>
> Return a bounded, paginated collection of visible Product variants and their ProductSummary information.
>
> Requirements:
>
> - Deterministic default ordering with a unique tie-breaker.
> - Validated pagination parameters.
> - Named defaults and maximum page-size limits.
> - Consistent pagination metadata.
> - No duplicated products caused by joins.
> - Correct empty-result behavior.
> - Correct unavailable-product representation.
> - Set-based SQL pricing and availability.
> - No per-product N+1 queries.
>
> Reject malformed, unexpected or ambiguous query parameters according to the existing input-validation standard.
>
> Keep the query contract extensible for Task 006.
>
> Full filtering, user-selectable sorting, fuzzy search and relevance ranking are not required in this task.
>
> Update the API documentation and OpenAPI contract to reflect only implemented functionality.
>
> ## 7. Homepage architecture
>
> Implement:
>
> `GET /api/v1/homepage`
>
> The Homepage application service must aggregate active section configuration and dispatch the corresponding independent content providers.
>
> Read section identity, ordering, enablement, title keys and item limits from PostgreSQL.
>
> Do not hardcode the configured section list or order in the frontend.
>
> Use the existing four section types:
>
> - HERO_BANNERS
> - BEST_SELLERS
> - DEALS
> - NEW_ARRIVALS
>
> Keep providers within the existing modular monolith.
>
> Use an explicit, typed provider selection mechanism.
>
> Do not introduce a generic plugin framework, dynamic module discovery or additional services.
>
> Preserve deterministic section ordering by `sort_order` and ID.
>
> Validate configured limits and recognized section types.
>
> Reuse the Catalog ProductSummary model and shared pricing logic across product providers.
>
> ## 8. Hero Banners provider
>
> Read banners associated with the configured active HERO_BANNERS section.
>
> Include only active banners within their publication windows.
>
> Use the agreed half-open publication interval:
>
> `starts_at <= now < ends_at`
>
> Support absent start and end bounds.
>
> Apply deterministic ordering and the configured item limit.
>
> Return typed banner content containing the required public identifiers, title, description, image and safe internal target path.
>
> Banner titles and descriptions are database content, not static translation resources.
>
> Validate asset paths and navigation targets.
>
> Do not accept arbitrary external redirect targets, protocol-relative URLs or unsafe URL schemes.
>
> Do not implement banner management endpoints or scheduled publication jobs.
>
> ## 9. Best Sellers provider
>
> Determine popularity from actual completed orders.
>
> Use the total quantity sold per Product variant during the preceding 30 days.
>
> Requirements:
>
> - Count completed purchases only.
> - Aggregate order-item quantities, not the number of orders.
> - Include currently purchasable products only.
> - Rank by total sold quantity descending.
> - Apply the agreed deterministic product-ID tie-breaker.
> - Apply the configured item limit after eligibility and ranking.
>
> Use the actual current time in runtime behavior and a controlled clock in deterministic tests.
>
> Do not fabricate sales data or substitute arbitrary products when no recent purchases exist.
>
> Do not add popularity counters or dedicated bestseller tables.
>
> ## 10. Deals provider
>
> Select currently purchasable products with valid, comparable reference prices.
>
> Require:
>
> - Positive reference price.
> - Matching currency.
> - Current minimum purchasable price.
> - Discount of at least 10%.
>
> Use integer minor-unit arithmetic for the eligibility threshold and define consistent display rounding and overflow-safe calculations.
>
> Rank by discount with a deterministic product-ID tie-breaker.
>
> Apply configured limits after eligibility and ranking.
>
> Exclude missing reference prices, currency mismatches and unavailable products.
>
> Do not persist calculated discounts.
>
> ## 11. New Arrivals provider
>
> Select currently purchasable, visible Product variants.
>
> Order by:
>
> - `products.created_at DESC`
> - `products.id DESC`
>
> Apply the configured item limit.
>
> New Arrivals refers to recently added marketplace variants, not recently released games.
>
> Do not add dedicated tables or counters.
>
> ## 12. Homepage response and failure handling
>
> Return one ordered aggregate response containing typed sections.
>
> Use a documented discriminated response contract for banner and product sections.
>
> Distinguish:
>
> - Successfully populated sections.
> - Successfully empty sections.
> - Unavailable sections caused by provider failure.
>
> A provider failure must not be silently represented as an empty successful result.
>
> Log failures through the existing structured logging mechanism without exposing internal database errors or sensitive values.
>
> Preserve successful sections when an individual provider fails.
>
> If section configuration cannot be loaded safely, return an appropriate endpoint-level error using the existing error envelope.
>
> Keep error codes, HTTP status mappings, frontend localization and OpenAPI consistent.
>
> Do not create separate public endpoints for every homepage provider.
>
> ## 13. Database queries and privileges
>
> Keep all handwritten application SQL in dedicated files under `backend/db/queries/`.
>
> Generate typed Go queries using the existing sqlc configuration.
>
> Reuse existing SQL views and measured eligibility optimizations.
>
> Introduce set-based reads for product summaries and homepage collections.
>
> Do not execute individual price, availability, platform, region or cover queries for every returned product.
>
> Use bounded result sizes and deterministic ordering.
>
> Measure actual production queries with representative data and `EXPLAIN (ANALYZE, BUFFERS)` where appropriate.
>
> Do not introduce speculative indexes or rewrite working SQL without evidence.
>
> Keep generated code untouched.
>
> Regenerate through the pinned sqlc tool.
>
> Extend runtime database privileges only as necessary for the new public read operations.
>
> Verify that the runtime role can execute the new queries without gaining unnecessary access to:
>
> - Raw activation keys.
> - Password hashes.
> - Session and CSRF hashes.
> - Unrelated buyer information.
> - Unauthorized writes or DDL.
>
> Preserve all 25 application tables and the accepted database model.
>
> If a material schema change becomes necessary, document the reason and do not silently change approved business rules or applied migration history.
>
> ## 14. Frontend architecture
>
> Continue using Feature-Sliced Design.
>
> Introduce only the required Catalog and Homepage slices, widgets and product entities.
>
> Place reusable domain-specific ProductCard functionality within `entities/product/`.
>
> Use shared UI exclusively for domain-independent primitives.
>
> Reuse the existing:
>
> - MarketplaceLayout.
> - Header and Footer.
> - Container.
> - Button.
> - IconButton.
> - Input.
> - Axios transport.
> - TanStack Query client.
> - Error resolver.
> - Typed localization.
> - CSS tokens and semantic theme.
>
> Preserve the newly approved subtle rounding of interactive controls.
>
> Do not introduce a new UI framework or state-management library.
>
> ## 15. Dynamic homepage UI
>
> Replace the temporary introductory marketplace panel with real server-driven homepage sections.
>
> Render sections in the order received from the API.
>
> Use the section type to select the corresponding presentation component.
>
> Do not hardcode commercial section content, product collections, prices, discounts or banner images in React.
>
> Use recognized localized section title keys.
>
> Hide successfully empty sections.
>
> Render a suitable localized unavailable state for failed providers.
>
> Preserve successfully loaded sections during partial failures.
>
> Provide appropriate loading, error and empty states.
>
> Use reusable ProductCard and product collection components.
>
> The homepage should make one aggregated initial data request under successful fresh-load conditions, without unnecessary duplicate fetching.
>
> Configure the agreed 60-second initial freshness policy through the existing TanStack Query setup.
>
> Distinguish deliberate retry, invalidation and stale revalidation from duplicate requests.
>
> ## 16. ProductCard
>
> Implement one reusable ProductCard for homepage collections and catalog results.
>
> Follow the existing visual audit and design tokens.
>
> Include:
>
> - Cover image.
> - Product title.
> - Relevant platform and region information.
> - Formatted minimum purchasable price.
> - Optional reference price.
> - Optional discount.
> - Sold-out or unavailable state.
>
> Use locale-aware currency formatting.
>
> Do not calculate business-critical prices or eligibility independently in React.
>
> Handle missing or failed artwork safely using an approved local fallback.
>
> Preserve consistent card dimensions and responsive behavior.
>
> Do not create separate duplicated card implementations for Best Sellers, Deals, New Arrivals and Catalog.
>
> Product details navigation will be completed in Task 007. Do not introduce misleading active links to nonexistent pages.
>
> ## 17. Catalog page
>
> Implement the catalog route and connect it to the existing marketplace navigation.
>
> Render the backend-driven ProductGrid.
>
> Provide:
>
> - Basic pagination.
> - Loading state.
> - Error state and retry.
> - Empty state.
> - Unavailable product presentation.
> - Responsive grid behavior.
>
> Use the URL as the source of truth for pagination state.
>
> Preserve compatibility with future search, filter and sorting parameters.
>
> Do not introduce fake or nonfunctional filter controls.
>
> Full filter functionality, sorting options and search integration belong to Task 006.
>
> ## 18. Asset policy and seed data
>
> Reuse the existing protected development seeding workflow.
>
> Use original or appropriately licensed artwork.
>
> Do not download or redistribute Eneba product artwork, logos, fonts or CSS.
>
> Establish the minimal safe asset-path policy required for catalog covers and homepage banners.
>
> Do not build an external image proxy, upload service or asset-management system.
>
> Ensure referenced assets exist and can be served by the frontend.
>
> Expand the existing synthetic seed fixture only as necessary to demonstrate the implemented functionality and meet the agreed catalog requirements.
>
> Preserve existing purchases and SOLD keys.
>
> Do not reset existing development data.
>
> Do not fabricate historical sales solely to prevent an empty runtime Best Sellers section.
>
> Document the relationship between the fixed seed clock, deterministic tests and the live 30-day sales window.
>
> Keep asset and seed changes focused on actual marketplace demonstration needs.
>
> ## 19. Responsive design and accessibility
>
> Follow the existing Design System.
>
> Verify at:
>
> - 390px.
> - 768px.
> - 1440px.
> - 1920px.
> - Relevant intermediate widths.
>
> Use the established marketplace container, spacing, typography, palette and CSS cascade layers.
>
> Use adaptive grids and intentional mobile collection layouts.
>
> Avoid whole-page horizontal overflow.
>
> Preserve keyboard navigation, visible focus, meaningful headings, accessible image alternatives and reduced-motion behavior.
>
> Use native controls and CSS capabilities before introducing custom interactive frameworks.
>
> Do not build a generic carousel engine. Use the simplest accessible presentation suitable for the actual content.
>
> ## 20. Testing and verification
>
> ### Backend
>
> Add focused unit and PostgreSQL integration tests covering:
>
> - Catalog pagination and deterministic ordering.
> - Invalid pagination and unexpected input.
> - Published versus unpublished products.
> - Inactive platform, region, seller and offer behavior.
> - Available and sold-out products.
> - Minimum purchasable offer price.
> - Null unavailable prices.
> - Duplicate-free product summaries.
> - Homepage section enablement, ordering and limits.
> - Banner activity and publication boundaries.
> - Best Sellers time window, completed-order quantities and ties.
> - Deals threshold, currency compatibility and ordering.
> - New Arrivals ordering.
> - Empty versus failed providers.
> - Endpoint-level configuration failure.
> - Restricted-role query execution.
> - Safe public response DTOs.
>
> Use the existing protected disposable database verification workflow.
>
> Do not expand unrelated infrastructure merely to run tests.
>
> Run sqlc generation and compilation, Go formatting, architecture checks, vet, tests, build and applicable race checks.
>
> ### Frontend
>
> Add focused tests for:
>
> - ProductSummary and homepage response handling.
> - ProductCard rendering.
> - Available and unavailable price states.
> - Section ordering.
> - Empty and failed sections.
> - Catalog pagination.
> - Loading, error and retry behavior.
>
> Run all six existing frontend quality gates:
>
> - `npm run format:check`
> - `npm run lint`
> - `npm run typecheck`
> - `npm run check:architecture`
> - `npm run test`
> - `npm run build`
>
> Perform actual browser verification against the running Go API and PostgreSQL database.
>
> Verify that the displayed content originates from the backend.
>
> Check successful fresh-load request counts and the absence of N+1 fetching patterns.
>
> Capture representative screenshots of the homepage and catalog.
>
> Record only test results that were actually verified.
>
> ## 21. Documentation and AI history
>
> Update relevant existing documentation:
>
> - `docs/API.md`
> - `contracts/openapi.yaml`
> - Error-code contracts where necessary.
> - `docs/ARCHITECTURE.md`
> - `docs/DESIGN_SYSTEM.md`
> - `docs/DATABASE.md`
> - `docs/DECISIONS.md`
> - `docs/TESTING.md`
> - `docs/ROADMAP.md`
> - Application READMEs.
>
> Append a dedicated entry to:
>
> `docs/IMPLEMENTATION_REPORT.md`
>
> Title:
>
> `Task 005 — Catalog & Homepage Vertical Slice`
>
> Include architecture decisions, implemented endpoints, DTO contracts, provider behavior, SQL queries, query-plan evidence, runtime privileges, frontend structure, screenshots, seed changes, actual verification results and remaining limitations.
>
> Preserve previous report entries.
>
> Export the complete available native AI conversation according to `AGENTS.md`.
>
> Use the next available Task 005 transcript filename, for example:
>
> `docs/ai-logs/005_1_catalog-homepage.md`
>
> Update the transcript index.
>
> Do not fabricate unavailable history or include credentials.
>
> ## 22. Out of scope
>
> Do not implement:
>
> - Full search and fuzzy matching.
> - Search suggestions.
> - Full catalog filtering and selectable sorting.
> - Product details and seller comparison.
> - Authentication.
> - Guest or authenticated cart.
> - Checkout.
> - Payment simulation.
> - Order history.
> - Digital key delivery.
> - Personalized recommendations.
> - Admin or seller interfaces.
> - Redis, Elasticsearch or new infrastructure frameworks.
> - Additional foundation refactoring.
> - CI/CD workflows.
> - Production deployment.
>
> ## 23. Acceptance criteria
>
> Task 005 is complete when:
>
> - PostgreSQL-backed homepage and catalog endpoints work.
> - All four homepage providers are implemented.
> - Section configuration originates from PostgreSQL.
> - Product summaries use shared eligibility and pricing rules.
> - Catalog pagination works.
> - Available and unavailable products display correctly.
> - Homepage sections distinguish empty and failed states.
> - React displays actual backend content.
> - Fresh homepage load uses one aggregated data request.
> - No application-level N+1 queries are introduced.
> - Restricted runtime privileges remain effective.
> - Existing frontend and backend architecture conventions are preserved.
> - Integration and regression checks pass.
> - Responsive browser verification is completed.
> - Documentation and available AI history are updated.
> - Remaining limitations are disclosed.
>
> Keep the implementation focused on delivering a working vertical slice.
>
> Do not create Git commits unless explicitly requested.
>
> Stop after Task 005. Do not proceed to Task 006 before independent review and acceptance.

<!-- native-message:2710 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the Task 005 attachment and check the repository baseline before making changes.

<!-- native-message:2747 -->

## Assistant · progress

> [!IMPORTANT]
> The existing views already define catalog visibility and offer eligibility. I’ll build the new reads on those rules, use bounded page and page-size parameters, and give the runtime login access to aggregate sales without granting access to buyer records. I’ll document the response contract before wiring the consumers.

<!-- native-message:2799 -->

## Assistant · progress

> [!IMPORTANT]
> The compact seed has seven visible variants. I’ll add synthetic variants, offers, and stock to reach the documented 20-product minimum and exercise pagination, while keeping the existing purchase history intact. I’ll use the imagegen skill for an original Neon Harbor banner.

<!-- native-message:2984 -->

## Assistant · progress

> [!IMPORTANT]
> The live browser checks passed, including one homepage request per fresh load and one request per catalog page. The larger SQL fixture exposed a problem: Deals took 4.23 seconds, beyond the default query timeout. I’ll change that read to aggregate eligible offers in one pass, then rerun the plans and eligibility tests.

<!-- native-message:2998 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/pages/catalog/catalog-api.ts
>
> ## Open tabs:
> - catalog-api.ts: frontend/src/pages/catalog/catalog-api.ts
> - catalog.types.ts: frontend/src/pages/catalog/catalog.types.ts
> - ProductCard.module.css: frontend/src/entities/product/ProductCard.module.css
> - product.types.ts: frontend/src/entities/product/product.types.ts
> - product-validation.ts: frontend/src/entities/product/product-validation.ts
> </external_ide_context>

<!-- native-message:2999 -->

## User

> [!TIP]
> please continue workiing. you were interuppted because of credits linit
>

<!-- native-message:3002 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll resume Task 005 from the current worktree. The SQL change was in place when work stopped, so I’ll rerun the production query plans before finishing the regression checks, screenshots, and reviewer documentation.

<!-- native-message:3150 -->

## Assistant · progress

> [!IMPORTANT]
> The revised plans finished in 56–73 ms for the four product reads on the 3,000-variant fixture. The live browser run also verified that a failed provider leaves the other sections visible, and that invalid homepage configuration returns a safe 503. I’m recording the measured results and final captures now.

<!-- native-message:3178 -->

## Assistant

> [!IMPORTANT]
> Task 005 is ready for independent review. Pixel Relay now serves a PostgreSQL-backed homepage with four providers and a paginated catalog with 20 visible demo variants. Catalog and homepage share pricing and availability rules. Unavailable products show no price, and a failed homepage provider leaves the other sections visible.
>
> **Verified:** The Go and frontend quality gates, 17 Vitest tests, PostgreSQL integration checks, and Linux race suite passed. Chromium confirmed one API request per fresh homepage load and one per catalog page at all four requested widths. After the SQL change, the four product reads took 56–73 ms on the 3,000-variant fixture.
>
> Migration 008 preserves all 25 application tables. Existing user databases were left untouched. Search, filters, and product details remain outside this milestone. No commits were created.
>
> [Desktop homepage](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-005/homepage-1440.png) · [Mobile catalog](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-005/catalog-390.png) · [All screenshots](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-005/README.md)
>
> [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md#task-005--catalog--homepage-vertical-slice) · [Original artwork](D:/Projects/Internship/Marketplace_Eneba/frontend/public/images/neon-harbor.webp) · [Native AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/005_1_catalog-homepage.md)
