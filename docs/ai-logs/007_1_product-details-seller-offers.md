# Task 007 — Product Details & Seller Offers

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:5004 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/features/product-search/SearchCombobox.tsx
>
> ## Open tabs:
> - SearchCombobox.tsx: frontend/src/features/product-search/SearchCombobox.tsx
> - openapi.yaml: contracts/openapi.yaml
> - .env.example: .env.example
> - .env: .env
> - ProductSearch.tsx: frontend/src/features/product-search/ProductSearch.tsx
> </external_ide_context>

<!-- native-message:5005 -->

## User

> [!TIP]
> \# Task 007 — Product Details & Seller Offers\
> \
> \## 1. Objective\
> \
> Implement the public product-details vertical slice, including product navigation, type-specific characteristics, variant navigation, seller comparison, offer selection, pricing and availability.\
> \
> Tasks 001–006, including all Task 006 refinements, are accepted.\
> \
> Preserve the working homepage, catalog, search, filters, sorting and pagination. The user has made additional SearchBox changes locally. Preserve those changes and do not reopen the accepted search implementation unnecessarily.\
> \
> \## 2. Mandatory context\
> \
> Before implementation, read:\
> \
> \- \`AGENTS.md\`\
> \- \`README.md\`\
> \- \`backend/README.md\`\
> \- \`frontend/README.md\`\
> \- \`docs/REQUIREMENTS.md\`\
> \- \`docs/DOMAIN_DESIGN_ROADMAP.md\`\
> \- \`docs/ARCHITECTURE.md\`\
> \- \`docs/ENGINEERING_STANDARDS.md\`\
> \- \`docs/DESIGN_SYSTEM.md\`\
> \- \`docs/VISUAL_AUDIT.md\`\
> \- \`docs/API.md\`\
> \- \`docs/DATABASE.md\`\
> \- \`docs/DECISIONS.md\`\
> \- \`docs/TESTING.md\`\
> \- \`docs/ROADMAP.md\`\
> \- \`docs/IMPLEMENTATION_REPORT.md\`\
> \- Existing OpenAPI and error-code contracts.\
> \
> Pay particular attention to Requirement R04 and Sections 5, 6, 14 and 17 of the Domain Design Roadmap.\
> \
> Inspect the actual current repository, including existing Catalog services, generated queries, ProductSummary, ProductCard, SearchBox and routing.\
> \
> Preserve all existing user changes.\
> \
> \## 3. Engineering standards\
> \
> All previously approved engineering conventions remain mandatory:\
> \
> \- SOLID where appropriate.\
> \- DRY, KISS and YAGNI.\
> \- Composition over inheritance.\
> \- Separation of concerns.\
> \- Single source of truth.\
> \- High cohesion and low coupling.\
> \- Explicit dependency injection.\
> \- Native-first implementation.\
> \- Semantic Constants, Configuration and Source Ownership.\
> \- Strict input validation and parameterized SQL.\
> \- Bounded operations and context propagation.\
> \- Feature-Sliced Design.\
> \- Strict TypeScript.\
> \- Dedicated TypeScript type files.\
> \- Public slice APIs.\
> \- Relative imports within modules and \`@/\` imports across module boundaries.\
> \- Centralized error handling and localization.\
> \- The existing 150-physical-line limit and documented exceptions.\
> \
> Use patterns only where they solve concrete problems.\
> \
> Do not introduce unnecessary repositories, services, interfaces, utility frameworks, abstractions or dependencies.\
> \
> Do not refactor dbverify or previously accepted infrastructure.\
> \
> \## 4. Public API\
> \
> Implement the existing planned endpoint:\
> \
> \`GET /api/v1/products/{slug}\`\
> \
> Return a single aggregate product-details response containing:\
> \
> \- The existing ProductSummary information.\
> \- Catalog-item description.\
> \- Applicable product characteristics.\
> \- Genres and relevant artwork.\
> \- Available published sibling variants.\
> \- Active offers from active sellers.\
> \- Current minimum purchasable price.\
> \- Per-offer availability and seller feedback.\
> \
> Define and document the exact DTO contract before implementing consumers.\
> \
> Preserve integer minor units and explicit currencies.\
> \
> Use explicit nullable values and empty collections where appropriate.\
> \
> Validate slugs against the existing database length and format constraints.\
> \
> Reject unexpected query parameters.\
> \
> Ensure the new route does not interfere with \`/products\`, \`/products/filters\` or search endpoints. Address reserved route identifiers explicitly.\
> \
> Return the existing safe not-found error for nonpublic or nonexistent products. Distinguish invalid requests, unavailable database reads and internal errors using the established error contract.\
> \
> Preserve existing request deadlines, database timeouts and cancellation behavior.\
> \
> \## 5. Backend organization\
> \
> Extend the existing Catalog module.\
> \
> Reuse appropriate existing application and infrastructure boundaries.\
> \
> Introduce narrow consumer-owned interfaces only where justified.\
> \
> Keep domain models independent of sqlc, pgx and HTTP transport.\
> \
> Reuse ProductSummary and its pricing logic rather than creating a parallel product representation.\
> \
> Use dedicated product-details and offer read models where their information differs meaningfully from existing models.\
> \
> Wire dependencies through the existing composition root.\
> \
> Preserve frontend-independent backend startup behavior.\
> \
> \## 6. Catalog visibility and characteristics\
> \
> Reuse existing catalog visibility and eligibility rules.\
> \
> A publicly visible product must satisfy the agreed catalog-item publication, product publication, platform, region and subtype requirements.\
> \
> Do not expose unpublished products or variants associated with inactive reference records.\
> \
> Load characteristics from the existing normalized tables:\
> \
> \- \`game_details\`\
> \- \`game_variants\`\
> \- \`gift_card_details\`\
> \- \`subscription_details\`\
> \- \`catalog_item_genres\`\
> \- \`genres\`\
> \- \`catalog_item_images\`\
> \
> Apply the subtype rules from Section 17.2 of the Domain Design Roadmap.\
> \
> GAME requires game metadata and edition. DLC has edition and optional descriptive game metadata. GIFT_CARD has face value and currency. SUBSCRIPTION has duration and unit. SOFTWARE has no additional specialized detail row.\
> \
> Do not fabricate missing characteristics or create generic JSON attributes.\
> \
> Use existing descriptive content for activation guidance. Do not create a new activation-instructions subsystem.\
> \
> Distinguish gift-card face value from EUR settlement prices.\
> \
> \## 7. Variant navigation\
> \
> Expose a bounded, deterministic collection of visible variants belonging to the same CatalogItem.\
> \
> Include the identifiers, slugs and characteristics needed to distinguish variants meaningfully.\
> \
> Provide navigation to the selected variant's actual product-details URL.\
> \
> Keep platform, region, edition, denomination and duration distinctions accurate.\
> \
> Do not generate nonexistent combinations of variant characteristics.\
> \
> Exclude unpublished and otherwise nonpublic variants.\
> \
> Published sold-out variants may remain visible.\
> \
> Prefer simple variant links over a complex configurator.\
> \
> \## 8. Seller offers\
> \
> Reuse the existing marketplace availability projections and queries, including \`ListProductOffers\` where appropriate.\
> \
> Return the information necessary for seller comparison:\
> \
> \- Offer ID.\
> \- Seller ID and display name.\
> \- Current offer price and currency.\
> \- Positive and total feedback counts.\
> \- Derived feedback percentage or equivalent explicit rating data.\
> \- Available quantity.\
> \- Derived purchasable availability.\
> \
> Optional seller artwork or descriptions should be included only if genuinely required by the interface.\
> \
> Include active offers from active sellers even when their available quantity is zero.\
> \
> Exclude inactive sellers and inactive offers.\
> \
> Do not represent sold-out offers as a separate stored OfferStatus.\
> \
> Use deterministic ordering:\
> \
> 1\. Purchasable offers first.\
> 2\. Price ascending.\
> 3\. Offer ID as the unique tie-breaker.\
> \
> Bound the returned collection. Document the selected limit and ensure the cheapest purchasable offer remains present. Do not silently misrepresent a truncated offer collection as complete.\
> \
> \## 9. Pricing and availability\
> \
> Preserve the established commercial invariants:\
> \
> \- Offer owns the sale price.\
> \- Product does not own a persisted sale price.\
> \- Available DigitalKeys determine stock.\
> \- The minimum product price comes from eligible purchasable offers.\
> \- Unavailable products have null minimum price.\
> \- Reference price and discount require comparable currencies.\
> \- No available key values are exposed.\
> \
> Reuse existing shared pricing and eligibility mechanisms.\
> \
> Do not introduce a third independent minimum-price calculation.\
> \
> Maintain consistency between homepage, catalog, search and product-details pricing.\
> \
> Ensure the aggregate response is internally consistent, including its product minimum price and displayed offers. Use an appropriate existing transaction boundary or a consistent SQL read strategy if multiple queries could otherwise produce contradictory data.\
> \
> Add parity tests covering the existing summary and new detail responses.\
> \
> Selection is not a reservation. Availability is a read-time observation and must be revalidated during future cart and checkout operations.\
> \
> \## 10. Seller feedback\
> \
> Use existing positive and total feedback counts.\
> \
> Derive the positive percentage safely.\
> \
> Handle zero feedback explicitly without division by zero or fabricated ratings.\
> \
> Use consistent rounding and locale-aware presentation.\
> \
> Do not add reviews, review submission, rating counters or a seller-management system.\
> \
> \## 11. Database access and SQL\
> \
> Keep all handwritten business SQL under \`backend/db/queries/\`.\
> \
> Generate typed Go queries using the pinned sqlc tool.\
> \
> Reuse the existing queries and views where appropriate:\
> \
> \- \`GetPublishedCatalogItemBySlug\`\
> \- \`GetPublishedProductBySlug\`\
> \- \`ListPublishedProductsByCatalogItem\`\
> \- \`ListProductOffers\`\
> \- \`GetMinimumPurchasableOfferPrice\`\
> \
> Adapt or extend these queries only where necessary.\
> \
> Avoid application-level N+1 queries when loading characteristics, variants or seller offers.\
> \
> Use bounded result sets and propagate request contexts.\
> \
> Measure representative product-details and seller-offer queries using \`EXPLAIN (ANALYZE, BUFFERS)\`.\
> \
> Preserve migrations 001–010 and all 25 application tables.\
> \
> No schema migration is expected for ordinary product-details implementation. If a change is genuinely necessary, justify it and use a narrowly scoped forward migration.\
> \
> Extend runtime read privileges only to the necessary public characteristics.\
> \
> Do not expose raw digital keys, credential hashes, private buyer information or unauthorized writes.\
> \
> Verify restricted-role permissions using the existing disposable database workflow.\
> \
> Do not modify or reset the user's persistent database.\
> \
> \## 12. Frontend navigation\
> \
> Implement the product-details route:\
> \
> \`/products/:slug\`\
> \
> Reuse MarketplaceLayout and existing React Router configuration.\
> \
> Make existing ProductCards navigable from:\
> \
> \- Homepage collections.\
> \- Ordinary catalog results.\
> \- Filtered catalog results.\
> \- Search results.\
> \
> Enable direct product navigation when selecting a search suggestion by keyboard or pointer.\
> \
> Use the actual product slug, not its title as a substitute identifier.\
> \
> Keep View all results and ordinary search submission navigating to the filtered catalog.\
> \
> Do not break current SearchBox behavior, debounce, cancellation or keyboard accessibility.\
> \
> Preserve browser history and previously committed catalog criteria when returning from a product page.\
> \
> Use semantic links rather than clickable noninteractive elements.\
> \
> Keep route definitions owned by the appropriate module and preserve FSD dependency direction.\
> \
> \## 13. Product-details page\
> \
> Implement a responsive product-details layout containing:\
> \
> \- Breadcrumb navigation.\
> \- Product artwork.\
> \- Product title.\
> \- Platform and region.\
> \- Applicable type-specific characteristics.\
> \- Published variant navigation.\
> \- Product description.\
> \- Purchase panel.\
> \- Seller-offer comparison.\
> \
> Reuse existing Artwork, Container, Button, IconButton, request-state and localization infrastructure.\
> \
> Follow the established purple and yellow visual language.\
> \
> Use the 1200px content area and the documented 830px information / 350px purchase-panel proportions as desktop references.\
> \
> Stack the sections naturally on smaller screens.\
> \
> Preserve existing 5px interactive-control rounding, semantic color tokens, typography, spacing and CSS cascade layers.\
> \
> Do not introduce a generic gallery, tab framework or carousel engine solely for this page.\
> \
> Render descriptive backend text safely as ordinary text. Do not inject untrusted HTML.\
> \
> \## 14. Offer selection\
> \
> Implement local selection using the actual offer ID.\
> \
> Default to the cheapest available offer.\
> \
> Allow the user to select another purchasable offer.\
> \
> Update the purchase panel to reflect the selected offer's seller, price and availability.\
> \
> Distinguish the product's minimum available price from the selected offer's price.\
> \
> If showing a selected-offer discount, use that offer's actual price and a comparable reference value. Do not reuse the minimum-price discount when it does not apply.\
> \
> Do not permit selection of sold-out offers.\
> \
> Preserve a valid explicit selection during ordinary background data refreshes.\
> \
> If the selected offer becomes unavailable, clearly communicate that change and require an appropriate new selection. Do not silently replace the user's chosen seller.\
> \
> Reset selection appropriately when navigating to a different product variant.\
> \
> Do not introduce global selection state or a generic selection framework.\
> \
> \## 15. Purchase panel and future cart integration\
> \
> Prepare the purchase panel and its offer-selection boundary for Task 009.\
> \
> The selected commercial identifier must be \`offerId\`, not \`productId\`.\
> \
> Do not implement:\
> \
> \- Guest cart storage.\
> \- Account cart.\
> \- Cart mutations.\
> \- Inventory reservation.\
> \- Checkout.\
> \- Payment simulation.\
> \
> Any Add to cart control represented during this milestone must remain honestly unavailable, with an appropriate localized explanation.\
> \
> Do not simulate a successful cart operation, show a fabricated cart count or create temporary cart infrastructure.\
> \
> \## 16. Frontend server state\
> \
> Reuse the existing TanStack Query client and Axios transport.\
> \
> Create one canonical product-details query definition keyed by product slug.\
> \
> Validate the aggregate response at the frontend boundary.\
> \
> Preserve the existing public error resolver and typed localization.\
> \
> Use a named freshness policy appropriate for price and stock data.\
> \
> Ensure navigation between products propagates cancellation and never displays stale product details as the new product.\
> \
> Avoid duplicate requests for separate components consuming the same details response.\
> \
> Do not mirror complete query data into local state.\
> \
> Do not introduce manual effect-driven HTTP fetching or unnecessary memoization.\
> \
> \## 17. Loading, error and unavailable states\
> \
> Implement:\
> \
> \- Initial product loading.\
> \- Recoverable request failure.\
> \- Product not found.\
> \- Product without seller offers.\
> \- Product with only sold-out offers.\
> \- Missing optional characteristics.\
> \- Missing or failed artwork.\
> \- Changed or unavailable selected offer.\
> \
> Do not render zero prices for unavailable products.\
> \
> Keep the interface stable and usable during background revalidation.\
> \
> Provide appropriate retry and catalog navigation controls.\
> \
> Use the existing shared request-state components where practical.\
> \
> \## 18. Design and accessibility\
> \
> Preserve the established Design System and all accepted UI refinements.\
> \
> All new static user-facing text must use typed i18n resources.\
> \
> Use accessible semantic markup for:\
> \
> \- Headings.\
> \- Links.\
> \- Offer selection.\
> \- Buttons.\
> \- Seller ratings.\
> \- Availability indicators.\
> \- Product images.\
> \
> Ensure keyboard access and visible focus.\
> \
> Do not communicate selected, available or sold-out states through color alone.\
> \
> Check long product names, long seller names and missing optional information.\
> \
> Verify responsive behavior at:\
> \
> \- 390px.\
> \- 768px.\
> \- 1440px.\
> \- 1920px.\
> \
> Inspect relevant intermediate widths and browser zoom.\
> \
> No whole-page horizontal overflow.\
> \
> Use original or appropriately licensed assets. Preserve the existing safe asset-path policy.\
> \
> \## 19. Backend verification\
> \
> Add focused tests covering:\
> \
> \- Valid product slug.\
> \- Malformed and unknown slugs.\
> \- Nonpublic products.\
> \- Reserved route compatibility.\
> \- All five product types.\
> \- Required and optional subtype characteristics.\
> \- Published sibling variants.\
> \- Multiple seller offers.\
> \- Inactive seller and offer exclusion.\
> \- Sold-out offer representation.\
> \- No-offer and all-sold-out products.\
> \- Cheapest purchasable price.\
> \- Pricing parity with catalog and search.\
> \- Comparable reference prices.\
> \- Seller feedback with zero and nonzero totals.\
> \- Deterministic offer ordering and bounded results.\
> \- Restricted-role read permissions.\
> \- No raw key or private data exposure.\
> \- Request deadlines and cancellation.\
> \
> Run Go formatting, architecture checks, vet, tests, builds, sqlc regeneration and applicable race checks.\
> \
> Run PostgreSQL integration checks through the existing protected disposable database workflow.\
> \
> \## 20. Frontend verification\
> \
> Add focused tests covering:\
> \
> \- Product-details response validation.\
> \- ProductCard navigation.\
> \- Search suggestion navigation.\
> \- Variant navigation.\
> \- Default offer selection.\
> \- Explicit seller selection.\
> \- Selected-offer pricing.\
> \- Sold-out and unavailable selection.\
> \- Selection behavior during refresh.\
> \- Missing optional metadata.\
> \- Feedback and currency formatting.\
> \- Loading, error and not-found states.\
> \
> Run all six existing frontend quality gates:\
> \
> \- \`npm run format:check\`\
> \- \`npm run lint\`\
> \- \`npm run typecheck\`\
> \- \`npm run check:architecture\`\
> \- \`npm run test\`\
> \- \`npm run build\`\
> \
> Reuse the existing browser verification approach.\
> \
> Verify the main product-details flow against the real Go API and PostgreSQL database.\
> \
> Check that a successful fresh product navigation does not cause unnecessary duplicate product-details requests.\
> \
> Verify mobile and desktop interaction, browser history and direct product URLs.\
> \
> Capture representative screenshots.\
> \
> Record only actually executed checks and observed results.\
> \
> \## 21. Documentation and AI history\
> \
> Update relevant existing documentation:\
> \
> \- \`docs/API.md\`\
> \- \`contracts/openapi.yaml\`\
> \- Error-code contracts where necessary.\
> \- \`docs/ARCHITECTURE.md\`\
> \- \`docs/DATABASE.md\`\
> \- \`docs/DESIGN_SYSTEM.md\`\
> \- \`docs/DECISIONS.md\`\
> \- \`docs/TESTING.md\`\
> \- \`docs/ROADMAP.md\`\
> \- Application READMEs.\
> \
> Append an entry to \`docs/IMPLEMENTATION_REPORT.md\`:\
> \
> \`Task 007 — Product Details & Seller Offers\`\
> \
> Include implemented scope, API contract, architecture, variant navigation, seller selection, pricing consistency, database privileges, query-plan evidence, screenshots, actual test results and remaining limitations.\
> \
> Document any local database upgrade or runtime-grant reapplication requirements.\
> \
> Preserve previous implementation report entries.\
> \
> Export the complete available native AI conversation according to \`AGENTS.md\`.\
> \
> Use the next available Task 007 transcript filename, for example:\
> \
> \`docs/ai-logs/007_1_product-details-seller-offers.md\`\
> \
> Update the transcript index.\
> \
> Do not invent unavailable history.\
> \
> \## 22. Out of scope\
> \
> Do not implement:\
> \
> \- Authentication.\
> \- User registration.\
> \- Guest or authenticated cart.\
> \- Checkout.\
> \- Payment processing.\
> \- Digital key allocation or retrieval.\
> \- Seller accounts or seller management.\
> \- Reviews submission.\
> \- Wishlist functionality.\
> \- Inventory reservations.\
> \- Product recommendations.\
> \- Additional search infrastructure.\
> \- Unrelated component refactoring.\
> \- Database redesign.\
> \- CI/CD workflows.\
> \- Production deployment.\
> \
> \## 23. Acceptance criteria\
> \
> Task 007 is complete when:\
> \
> \- ProductCards navigate to actual product-details pages.\
> \- Search suggestions navigate to the correct product variant.\
> \- Product details originate from PostgreSQL.\
> \- Applicable type-specific characteristics display correctly.\
> \- Published variant navigation works.\
> \- Seller offers display real prices and availability.\
> \- Buyers can explicitly select a purchasable offer.\
> \- Sold-out offers cannot be selected.\
> \- Minimum product prices remain consistent across public endpoints.\
> \- The purchase panel reflects the selected offer.\
> \- No digital key values or private information are exposed.\
> \- No speculative cart implementation is introduced.\
> \- Existing homepage, catalog and search functionality remains intact.\
> \- Responsive layouts and keyboard interaction work.\
> \- All applicable quality gates pass.\
> \- Documentation, screenshots and available AI history are updated.\
> \- Remaining limitations are disclosed.\
> \
> Keep the implementation focused and proportionate to the internship assignment.\
> \
> Do not create Git commits unless explicitly requested.\
> \
> Stop after Task 007.\
> \
> Do not proceed to Task 008 before independent review and acceptance.
>

<!-- native-message:5008 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the product and offer requirements and inspect the current Catalog and SearchBox code. Then I’ll define the detail response, wire the page and navigation, and verify pricing and visibility against disposable PostgreSQL.

<!-- native-message:5038 -->

## Assistant · progress

> [!IMPORTANT]
> The existing visibility views and offer query cover the core catalog rules. I’ll reuse them in a read-only snapshot so the displayed minimum and seller offers reflect the same database state. The API will also flag truncated offer and variant lists.

<!-- native-message:5269 -->

## Assistant · progress

> [!IMPORTANT]
> The API, page and navigation are wired. I’m now testing that catalog and detail prices agree, that sold-out offers stay visible but unselectable, and that an explicit seller selection survives a background refresh.

<!-- native-message:5436 -->

## User

> [!TIP]
> <environment_context>
>   <current_date>2026-12-08</current_date>
>   <timezone>Europe/Vilnius</timezone>
>   <filesystem><workspace_roots><root>D:\Projects\Internship\Marketplace_Eneba</root></workspace_roots><permission_profile type="disabled"><file_system type="unrestricted" /></permission_profile></filesystem>
> </environment_context>

<!-- native-message:5441 -->

## Assistant · progress

> [!IMPORTANT]
> The live detail flow passed, including one request on fresh navigation and explicit seller reselection after stock changed. PostgreSQL measurements also showed that resolving the slug before expanding the visibility views reduced shared-buffer hits from about 15,900 to about 720 per lookup.

<!-- native-message:5591 -->

## Assistant · progress

> [!IMPORTANT]
> All six frontend checks and the protected PostgreSQL suite passed, including the Go race run. I’m finishing the browser regression checks for canceled detail requests and failed artwork, then I’ll verify the reviewer report and transcript.

<!-- native-message:5775 -->

## Assistant · progress

> [!IMPORTANT]
> The detail checks passed again, including request cancellation and the artwork fallback. The catalog smoke still has an intermittent timeout while opening suggestions at a responsive width. I’m checking the browser interaction so the test distinguishes a focus issue from a search regression.

<!-- native-message:5849 -->

## Assistant

> [!IMPORTANT]
> Implemented Task 007. Product cards, search suggestions and sibling variants now open real product URLs. The detail page shows type-specific information and lets buyers compare and select purchasable seller offers. One PostgreSQL snapshot keeps the displayed minimum price consistent with the returned offers. The API returns up to 32 offers and 32 sibling variants and signals when more exist.
>
> **Verification:** All six frontend quality gates passed, including 42 tests. Go checks and disposable PostgreSQL 18.7 integration and race checks passed. Live Chromium verification covered keyboard selection, browser history, request cancellation and one request per fresh detail navigation. The detail lookup used about 720 shared-buffer hits per probe, down from about 15,900 on the 3,000-variant fixture.
>
> **Local setup:** Reapply the scoped runtime grants for existing restricted database logins. Migration 010 remains current. Add to cart is disabled. A separate Windows startup probe without PostgreSQL was blocked by host antivirus. The final live regression passed with the Go API running in Linux.
>
> Changes are uncommitted on `DEV`. [Implementation report](/D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md#task-007--product-details--seller-offers) · [Screenshots](/D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-007/README.md) · [AI transcript](/D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/007_1_product-details-seller-offers.md)
