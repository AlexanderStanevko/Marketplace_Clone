# Task 006 — Search, Filtering & Sorting

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:3424 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: .env
>
> ## Open tabs:
> - .env: .env
> - .env.example: .env.example
> - -copy.env: -copy.env
> - MarketplaceHeader.types.ts: frontend/src/widgets/marketplace-header/MarketplaceHeader.types.ts
> - index.ts: frontend/src/widgets/homepage-sections/index.ts
> </external_ide_context>

<!-- native-message:3425 -->

## User

> [!TIP]
> \# Task 006 — Search, Filtering & Sorting\
> \
> \## 1. Objective\
> \
> Extend the existing PostgreSQL-backed marketplace catalog with fuzzy name search, search suggestions, combinable filters, deterministic sorting and responsive filter controls.\
> \
> Tasks 001–005, including the final Task 005 corrections, are accepted.\
> \
> The user has successfully restarted the local database and verified the working marketplace.\
> \
> Preserve the accepted foundation. Do not reopen completed infrastructure tasks.\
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
> \- Existing OpenAPI and public error-code contracts.\
> \
> Pay particular attention to Sections 5.3, 14 and 17 of the Domain Design Roadmap, and requirements R01 and R03.\
> \
> Inspect the actual implementation, including the Task 005 corrections, Migration 009, existing SQL views, trigram indexes, runtime permissions, request deadlines, Catalog module, frontend pagination and disabled Header search.\
> \
> Preserve all existing user changes.\
> \
> \## 3. Mandatory engineering conventions\
> \
> All previously approved engineering standards remain unchanged.\
> \
> Apply:\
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
> \- Strict input validation.\
> \- Parameterized SQL.\
> \- Context propagation and bounded operations.\
> \- Feature-Sliced Design.\
> \- Strict TypeScript.\
> \- Dedicated TypeScript type files.\
> \- Public slice APIs.\
> \- Relative imports within modules.\
> \- \`@/\` imports across slice boundaries.\
> \- Centralized error handling and localization.\
> \- The existing 150-physical-line limit and documented exceptions.\
> \
> Use design patterns only where they solve concrete problems.\
> \
> Do not introduce custom frameworks, generic repository abstractions, unnecessary interfaces, speculative utilities or new infrastructure.\
> \
> Prefer existing tools and libraries.\
> \
> Do not add dependencies without concrete justification.\
> \
> \## 4. Backend organization\
> \
> Extend the existing Catalog module with search, filtering, sorting and suggestions.\
> \
> Do not create a standalone search service or an independent search infrastructure module.\
> \
> Reuse:\
> \
> \- ProductSummary.\
> \- Existing Catalog application and infrastructure boundaries.\
> \- Existing database visibility, eligibility and pricing rules.\
> \- sqlc and pgxpool.\
> \- Existing HTTP error mapping.\
> \- Existing request deadlines and database timeout policies.\
> \
> Keep request parsing in transport, business rules in the appropriate application/domain packages and SQL execution in infrastructure adapters.\
> \
> Introduce typed search and filter criteria with validated values.\
> \
> Do not expose generated database structures directly through the public API.\
> \
> \## 5. Public API\
> \
> Extend:\
> \
> \`GET /api/v1/products\`\
> \
> Implement:\
> \
> \`GET /api/v1/search/suggestions\`\
> \
> Implement a minimal filter-options endpoint:\
> \
> \`GET /api/v1/products/filters\`\
> \
> Document exact request parameters, accepted values, limits and response schemas before implementation.\
> \
> Preserve compatibility with existing catalog clients that supply only page and pageSize.\
> \
> Recommended catalog parameters:\
> \
> \- \`q\`\
> \- \`type\`\
> \- \`platform\`\
> \- \`region\`\
> \- \`genre\`\
> \- \`minPrice\`\
> \- \`maxPrice\`\
> \- \`availability\`\
> \- \`sort\`\
> \- \`page\`\
> \- \`pageSize\`\
> \
> Use repeated parameters for explicitly supported multi-select dimensions, for example:\
> \
> \`platform=STEAM&platform=XBOX\`\
> \
> Scalar parameters must occur at most once.\
> \
> Reject ambiguous duplicate scalar parameters and define deterministic handling of duplicate multi-select values.\
> \
> Preserve the existing response envelope:\
> \
> \`{items, page, pageSize, hasNext}\`\
> \
> Retain lookahead pagination unless a concrete requirement justifies changing it.\
> \
> Do not introduce exact result counts solely for decorative UI.\
> \
> \## 6. Search behavior\
> \
> Use PostgreSQL and the existing pg_trgm extension.\
> \
> Search both:\
> \
> \- \`catalog_items.name\`\
> \- \`products.name\`\
> \
> Implement deterministic relevance classes:\
> \
> 1\. Case-insensitive exact match.\
> 2\. Prefix match.\
> 3\. Substring match.\
> 4\. Bounded fuzzy match.\
> \
> A higher-priority match class must always rank before a lower-priority class.\
> \
> For products matching both names, use the strongest match rather than adding duplicate rows.\
> \
> Within the same match class, apply appropriate deterministic scoring and a unique product-ID tie-breaker.\
> \
> For normalized queries of one or two characters, use prefix matching only.\
> \
> For longer queries, enable partial and fuzzy matching.\
> \
> Choose and document an appropriate trigram similarity threshold using representative tests, including realistic misspellings and unrelated queries.\
> \
> Do not arbitrarily lower the threshold until every query produces results.\
> \
> Use the existing trigram indexes where beneficial.\
> \
> Do not implement Go-side fuzzy scanning over the entire catalog.\
> \
> Do not introduce Elasticsearch, Redis, Meilisearch or another search service.\
> \
> \## 7. Search normalization and input validation\
> \
> Define one explicit normalization policy:\
> \
> \- Trim surrounding whitespace.\
> \- Normalize repeated internal whitespace appropriately.\
> \- Preserve meaningful Unicode characters and punctuation.\
> \- Enforce valid text encoding.\
> \- Limit search length to 100 Unicode characters, with an appropriate request-byte bound.\
> \- Treat SQL LIKE wildcard characters and escape characters literally.\
> \- Use parameterized SQL for every user-controlled value.\
> \
> An absent or blank normalized search query means ordinary catalog browsing.\
> \
> Do not apply generic sanitization or HTML transformations to search text.\
> \
> Reject unexpected parameters, unsupported enum values, malformed numeric values, excessive query sizes and oversized filter collections.\
> \
> Update the existing raw-query validation to support only the explicitly allowed repeated multi-select parameters.\
> \
> Preserve strict validation for all scalar parameters.\
> \
> \## 8. Catalog filters\
> \
> Implement:\
> \
> \- Product type.\
> \- Platform.\
> \- Region.\
> \- Genre.\
> \- Minimum price.\
> \- Maximum price.\
> \- Availability.\
> \
> Use AND across filter dimensions and OR within a multi-select dimension.\
> \
> Use stable database identifiers or documented reference codes for filter values.\
> \
> Do not use display labels as database identifiers.\
> \
> Use the existing catalog item genre relationship and avoid duplicate products when multiple genres match.\
> \
> Filter prices using the minimum currently purchasable offer price.\
> \
> Use integer minor units with EUR currency.\
> \
> Validate nonnegative price bounds and enforce the existing maximum monetary bound.\
> \
> Reject minimum prices greater than maximum prices.\
> \
> When a price bound is present, exclude products without a current purchasable price.\
> \
> Availability must be derived from the existing marketplace eligibility rules.\
> \
> Support all products, in-stock products and sold-out products.\
> \
> Do not introduce publisher or developer filtering.\
> \
> \## 9. Filter options\
> \
> Expose the necessary public filter options through the filter-options endpoint.\
> \
> Return valid product types and relevant platform, region and genre identifiers with display names.\
> \
> Exclude inactive reference values where applicable.\
> \
> Use bounded, deterministic reads.\
> \
> Do not expose unrelated persistence fields.\
> \
> Frontend must not hardcode the current seeded platform, region or genre collections.\
> \
> Keep reference-data caching separate from product-result caching.\
> \
> Dynamic facet counts, dependent facet recalculation and expensive per-filter aggregates are out of scope.\
> \
> \## 10. Sorting\
> \
> Support typed, allowlisted sorting values for:\
> \
> \- Relevance.\
> \- Newest.\
> \- Name ascending.\
> \- Name descending.\
> \- Price ascending.\
> \- Price descending.\
> \
> Use the existing newest ordering when no search query is supplied.\
> \
> Use relevance by default when a nonempty search query is supplied.\
> \
> Define and document behavior when relevance is explicitly requested without a query.\
> \
> For price sorting, unavailable prices must appear last in both directions.\
> \
> Use a unique deterministic tie-breaker for every sort order.\
> \
> Apply sorting before pagination.\
> \
> Never interpolate arbitrary user input into SQL identifiers or ORDER BY clauses.\
> \
> Use static sqlc queries or a small, justified static ordering mechanism.\
> \
> Do not sort only the current frontend page.\
> \
> \## 11. Suggestions\
> \
> Implement bounded search suggestions using the same normalization, matching, visibility and relevance rules as the catalog.\
> \
> Default maximum suggestion count: eight.\
> \
> Use the shared ProductSummary contract or a smaller justified projection without duplicating pricing or eligibility rules.\
> \
> Do not return unpublished products, unsafe asset paths or internal inventory information.\
> \
> Return an empty collection when no products match.\
> \
> Avoid duplicate product variants caused by joins.\
> \
> Do not fabricate suggestions or use frontend fixture data.\
> \
> Suggestions must not depend on the catalog's currently applied platform, region or price filters.\
> \
> Preserve the global search behavior.\
> \
> \## 12. SQL architecture and performance\
> \
> Keep all handwritten business SQL under \`backend/db/queries/\`.\
> \
> Generate Go access code using the existing pinned sqlc tool.\
> \
> Reuse the existing visibility views, marketplace pricing rules and ProductSummary projection.\
> \
> Avoid parallel independent implementations of search ranking for suggestions and catalog.\
> \
> Use shared SQL logic where practical. Where sqlc requires separate queries, keep the semantics aligned through focused parity tests.\
> \
> Investigate the existing materialized pricing CTE introduced in Migration 008.\
> \
> Measure whether search and selective filters can reduce unnecessary pricing and availability calculations.\
> \
> Do not assume that materialization is always beneficial or always harmful.\
> \
> Apply inexpensive selective conditions before expensive calculations where doing so preserves correctness.\
> \
> Avoid:\
> \
> \- Application-level N+1 queries.\
> \- Per-product price or stock queries.\
> \- Unbounded result sets.\
> \- Loading the entire catalog into Go.\
> \- Duplicated product rows.\
> \- Speculative indexes.\
> \- Generic dynamic SQL builders.\
> \
> Use representative EXPLAIN (ANALYZE, BUFFERS) evidence for:\
> \
> \- Exact name search.\
> \- Prefix search.\
> \- Substring search.\
> \- Typo search.\
> \- Narrow platform and region filters.\
> \- Combined genre and price filtering.\
> \- Price sorting.\
> \- Unfiltered catalog.\
> \- Suggestions.\
> \
> Reuse the established 3,000-variant performance fixture where practical.\
> \
> Report actual plans, timings, relevant row counts, index usage and major regressions.\
> \
> A sequential scan on a small table is not automatically a failure.\
> \
> \## 13. Database migration and permissions\
> \
> Preserve the accepted 25-table database model and migrations 001–009.\
> \
> Do not modify applied migration history.\
> \
> If SQL views, functions or indexes require changes, introduce a narrowly scoped forward migration.\
> \
> Do not add a dedicated search table or persist computed search scores, minimum prices or stock counts.\
> \
> Extend runtime privileges only as necessary.\
> \
> Verify that new search and filter queries do not grant access to activation key values, credentials, sessions, private buyer information or unauthorized writes.\
> \
> Use disposable databases for migration and integration verification.\
> \
> Do not reset or silently modify the user's existing database.\
> \
> Document any required upgrade or runtime-grant reapplication.\
> \
> \## 14. Frontend architecture\
> \
> Continue using Feature-Sliced Design.\
> \
> Introduce only the required feature slices for product search, catalog filtering and sorting.\
> \
> Reuse:\
> \
> \- Existing MarketplaceLayout.\
> \- MarketplaceHeader.\
> \- ProductCard.\
> \- ProductGrid.\
> \- Container.\
> \- Button.\
> \- IconButton.\
> \- Input.\
> \- Request-state components.\
> \- Axios transport.\
> \- TanStack Query client.\
> \- Error resolver.\
> \- Typed localization.\
> \- Existing design tokens.\
> \
> Keep ProductCard as the shared domain presentation component.\
> \
> Do not duplicate product presentation or create a separate component hierarchy solely for search results.\
> \
> Introduce Checkbox, Select or Dialog components only if actual use cases justify them.\
> \
> Prefer native accessible controls.\
> \
> \## 15. Header search\
> \
> Enable the existing global search input.\
> \
> Implement a responsive suggestions panel with appropriate loading, empty and error states.\
> \
> Use these initial named configuration values:\
> \
> \- Debounce: 300 milliseconds.\
> \- Maximum search length: 100 Unicode characters.\
> \- Maximum suggestions: eight.\
> \- Suggestions stale time: 30 seconds.\
> \
> Document adjustments if testing supports different values.\
> \
> Enable suggestion requests only for a valid nonempty normalized query while the suggestions interface is relevant.\
> \
> Propagate AbortSignal through TanStack Query and Axios.\
> \
> Prevent stale responses from replacing results for newer input.\
> \
> Use normalized query keys.\
> \
> Do not issue requests for every raw keystroke.\
> \
> Support:\
> \
> \- Keyboard navigation.\
> \- Enter to submit or select an active suggestion.\
> \- Escape to close the panel.\
> \- Clear input.\
> \- Appropriate focus behavior.\
> \- Accessible combobox semantics and result announcements.\
> \- Pointer interaction.\
> \- View all results.\
> \
> Submitting search navigates to the catalog with the normalized query and resets pagination.\
> \
> Until Task 007 implements product details, suggestion selection may navigate to catalog results using the selected product's title.\
> \
> Do not create broken product-detail links.\
> \
> Preserve the existing account and cart controls until their respective milestones.\
> \
> Update outdated unavailable-control messages so search is no longer described as disabled.\
> \
> \## 16. URL-based catalog state\
> \
> Make the URL the single source of truth for committed:\
> \
> \- Search query.\
> \- Selected filters.\
> \- Sort order.\
> \- Pagination.\
> \
> Use a single canonical serialization and parsing mechanism.\
> \
> Normalize filter collections so equivalent selections produce equivalent query keys.\
> \
> Preserve all relevant filter and sorting parameters during pagination.\
> \
> Reset the page to one when search, filters or sorting change.\
> \
> Perform each related URL update atomically rather than generating multiple intermediate requests.\
> \
> Browser Back and Forward must restore both controls and matching results.\
> \
> Directly opening or refreshing a filtered URL must produce the same results.\
> \
> Define predictable handling of invalid or unsupported browser URL values without creating navigation loops.\
> \
> Local draft state is acceptable for debounced input, uncommitted price values and temporary filter-panel interaction.\
> \
> Do not mirror committed URL state into unnecessary global or local state.\
> \
> \## 17. Catalog filter interface\
> \
> Implement the desktop filter sidebar and responsive mobile filter panel.\
> \
> Use the existing 220px desktop sidebar reference and adaptive results grid.\
> \
> Provide:\
> \
> \- Product-type selection.\
> \- Platform selection.\
> \- Region selection.\
> \- Genre selection.\
> \- Minimum and maximum price inputs.\
> \- Availability selection.\
> \- Clear/reset controls.\
> \- Active-filter indication.\
> \- Sort selector.\
> \
> Use accessible native controls where possible.\
> \
> For mobile, use a focused filter panel with clear apply and reset behavior.\
> \
> Ensure invalid price input does not generate repeated invalid API requests.\
> \
> Do not fetch catalog results on every intermediate price-input character.\
> \
> Preserve existing pagination, loading, error, empty and retry behavior.\
> \
> Display a localized no-results state with a clear way to remove restrictions.\
> \
> \## 18. Design and localization\
> \
> Follow the existing visual audit and Design System.\
> \
> Preserve:\
> \
> \- 1240px outer container.\
> \- 1200px content area.\
> \- Existing marketplace palette and semantic colors.\
> \- Existing CSS cascade layers.\
> \- CSS Modules.\
> \- Existing typography and spacing tokens.\
> \- 5px interactive-control rounding using \`--radius-md\`.\
> \- Square main panels and product cards where already specified.\
> \- Responsive card layouts.\
> \- Visible keyboard focus.\
> \- Reduced-motion support.\
> \
> Keep the desktop search suggestions panel consistent with the approximately 550px visual reference.\
> \
> Adapt it to available viewport width on mobile.\
> \
> Put all static labels, filter names, sorting labels, messages, accessibility text and validation errors into the existing typed i18n resources.\
> \
> Backend-driven product names and reference display names remain data.\
> \
> Do not introduce raw colors, duplicated styling systems or unnecessary design tokens.\
> \
> \## 19. React performance\
> \
> Preserve StrictMode and the single QueryClient.\
> \
> Use one canonical query definition and key factory for each resource.\
> \
> Include every relevant normalized parameter in catalog query keys.\
> \
> Use named freshness and retry policies.\
> \
> Distinguish intentional retries, background revalidation and cancellation from avoidable duplicate requests.\
> \
> Do not introduce:\
> \
> \- Manual effect-driven HTTP fetching.\
> \- Duplicated server state.\
> \- Unnecessary global state.\
> \- Blanket memoization.\
> \- Unjustified useCallback or useMemo.\
> \- Broad cache invalidation for unrelated resources.\
> \
> Changing local UI state without changing the committed search criteria must not trigger another catalog request.\
> \
> \## 20. Backend verification\
> \
> Add focused tests for:\
> \
> \- Exact, prefix, substring and fuzzy matching.\
> \- Match-class precedence.\
> \- Realistic typo queries.\
> \- Case-insensitive matching.\
> \- Unicode and whitespace normalization.\
> \- Literal LIKE wildcard handling.\
> \- Short one- and two-character queries.\
> \- No-match behavior.\
> \- Suggestions and catalog relevance consistency.\
> \- Unknown and malformed parameters.\
> \- Duplicate scalar parameters.\
> \- Oversized query and filter inputs.\
> \- Invalid price ranges and sort values.\
> \- AND/OR filter combinations.\
> \- Multiple matching genres without duplicates.\
> \- Every supported sort order.\
> \- Deterministic equal-score and equal-price ordering.\
> \- Null prices last in both price-sort directions.\
> \- Available and sold-out behavior.\
> \- Stable pagination on unchanged data.\
> \- Runtime permissions.\
> \- Request deadlines and cancellation.\
> \- Existing homepage and catalog regression behavior.\
> \
> Run applicable Go formatting, architecture checks, vet, tests, builds, PostgreSQL integration checks, sqlc regeneration and race checks.\
> \
> Use the existing protected disposable database workflow.\
> \
> \## 21. Frontend and browser verification\
> \
> Add reproducible focused tests covering:\
> \
> \- URL parsing and canonical serialization.\
> \- Filter combination behavior.\
> \- Query-key normalization.\
> \- Pagination parameter preservation.\
> \- Page reset when committed criteria change.\
> \- Search debounce.\
> \- Stale-response protection.\
> \- API response validation.\
> \- Filter reset behavior.\
> \- Loading, empty and error states.\
> \
> Reuse the existing test tooling.\
> \
> Where genuine browser interaction requires additional test support, justify the smallest suitable approach rather than adding an unnecessary testing framework.\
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
> Perform live browser verification against PostgreSQL and the Go API.\
> \
> Verify:\
> \
> \- Real search results and typo matching.\
> \- Combined filters.\
> \- All sorting modes.\
> \- Pagination with active filters.\
> \- Refresh and direct URL access.\
> \- Browser Back and Forward.\
> \- Suggestions keyboard navigation.\
> \- Rapid input and request cancellation.\
> \- Desktop filter sidebar.\
> \- Mobile filter panel.\
> \- No unintended duplicate requests.\
> \- No browser console errors.\
> \
> Check 390px, 768px, 1440px, 1920px and relevant intermediate widths.\
> \
> Capture representative screenshots.\
> \
> Record only actually executed checks and observed results.\
> \
> \## 22. Documentation and AI history\
> \
> Update relevant existing documentation:\
> \
> \- \`docs/API.md\`\
> \- \`contracts/openapi.yaml\`\
> \- Error-code contracts if required.\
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
> \`Task 006 — Search, Filtering & Sorting\`\
> \
> Include:\
> \
> \- Implemented scope.\
> \- Exact API contracts.\
> \- Search normalization and relevance rules.\
> \- Similarity threshold and justification.\
> \- Filtering and sorting semantics.\
> \- SQL implementation and measured query plans.\
> \- Runtime privileges.\
> \- Frontend architecture.\
> \- Cache and debounce policies.\
> \- Browser request evidence.\
> \- Screenshots.\
> \- Actual test results.\
> \- Dependency changes, if any.\
> \- Remaining limitations.\
> \- Existing database upgrade requirements.\
> \
> Preserve all previous report entries.\
> \
> Export the complete available native AI conversation according to \`AGENTS.md\`.\
> \
> Use the next available Task 006 transcript filename, for example:\
> \
> \`docs/ai-logs/006_1_search-filtering-sorting.md\`\
> \
> Update the transcript index.\
> \
> Do not invent unavailable history.\
> \
> \## 23. Out of scope\
> \
> Do not implement:\
> \
> \- Product details.\
> \- Seller comparison.\
> \- Authentication.\
> \- Cart.\
> \- Checkout.\
> \- Payment simulation.\
> \- Order history.\
> \- Digital key retrieval.\
> \- Personalized search or recommendations.\
> \- Search analytics infrastructure.\
> \- Dynamic facet counts.\
> \- Synonym administration.\
> \- External search services.\
> \- Redis or additional caching infrastructure.\
> \- Further dbverify refactoring.\
> \- Unrelated database redesign.\
> \- CI/CD workflows.\
> \- Production deployment.\
> \
> \## 24. Acceptance criteria\
> \
> Task 006 is complete when:\
> \
> \- Global search is functional.\
> \- Exact, partial and typo queries produce correct results.\
> \- Suggestions and catalog use consistent search semantics.\
> \- Search requests are debounced and stale responses cannot win.\
> \- All agreed filters work independently and in combination.\
> \- All supported sort modes work before pagination.\
> \- Unavailable products are handled consistently.\
> \- Filter options originate from backend data.\
> \- URL-based state supports refresh, direct links and browser history.\
> \- Existing catalog and homepage behavior remains intact.\
> \- Shared pricing and availability rules are preserved.\
> \- SQL performance is measured on representative data.\
> \- Runtime privileges remain restricted.\
> \- Desktop and mobile filter interfaces work.\
> \- Existing engineering conventions remain satisfied.\
> \- All applicable quality gates pass.\
> \- Documentation, screenshots and available AI history are updated.\
> \- Remaining limitations are disclosed.\
> \
> Keep the implementation focused and proportionate to the internship assignment.\
> \
> Do not create Git commits unless explicitly requested.\
> \
> Stop after Task 006.\
> \
> Do not proceed to Task 007 before independent review and acceptance.
>

<!-- native-message:3428 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the approved search requirements and inspect the Task 005 catalog first. Then I’ll document the API contract, implement the backend and UI, and verify the full slice against disposable PostgreSQL.

<!-- native-message:3527 -->

## Assistant · progress

> [!IMPORTANT]
> The API contract now specifies the query limits, repeated filters, and sort behavior. Catalog and suggestions will use the same search statement. It narrows candidates before pricing where the requested filter or sort permits it, and I’ll measure that on the existing performance fixture.

<!-- native-message:3777 -->

## Assistant · progress

> [!IMPORTANT]
> The first database benchmark exposed a regression from rechecking product visibility for each offer. I’ve restored the accepted Catalog and Homepage read path and changed the new search projection to compute visible IDs once per pricing read. I’ll rerun the plans to measure the difference.

<!-- native-message:4020 -->

## Assistant · progress

> [!IMPORTANT]
> The revised query plans finished in 49–114 ms on the 3,000-variant fixture. The live browser checks also passed at all five tested widths, including a canceled suggestion request, filtered pagination, history navigation, and mobile dialog focus.

<!-- native-message:4177 -->

## Assistant

> [!IMPORTANT]
> Implemented Task 006. The catalog now supports fuzzy title search, combinable filters, six sort modes, and pagination that preserves filters and sorting. Global search offers up to eight debounced suggestions with keyboard and pointer selection. The desktop sidebar and mobile filter dialog share URL-backed state, so refresh and browser history restore the same controls and results.
>
> **Verification passed.** All six frontend quality gates passed, including 26 Vitest tests. Go checks, PostgreSQL 18.7 integration and race checks, and live Chromium checks at eight viewport widths also passed. The browser confirmed that outdated suggestion requests were canceled. Representative SQL reads took **49–114 ms** on the 3,000-variant fixture.
>
> **Local upgrade:** Apply migration `010_catalog_search_projections.sql` and reapply `db/runtime_grants.sql` before starting the rebuilt backend. Verification used disposable databases. The changes are uncommitted.
>
> [Implementation report](/D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:385) · [Screenshots](/D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-006/README.md) · [AI transcript](/D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/006_1_search-filtering-sorting.md)
