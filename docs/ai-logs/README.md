# AI conversation history

Each Markdown transcript is an append-only record of the user and assistant messages visible in its original session. Keep the text, language and order from the original client. Use the native session export when available. For Codex sessions saved locally, the native thread archive can also supply the message text. Keep system metadata, private execution data and unreviewed raw exports outside the repository.

Name each file `<stage>_<order>_<description>.md`. Use a three-digit stage, start the order at 1 for each stage, and use a lowercase, hyphen-separated description. Keep the index in stage and order sequence.

Use a role heading and one GitHub Markdown alert per message. Put every line of a user prompt in `> [!TIP]` and every line of an assistant reply or progress update in `> [!IMPORTANT]`. Keep blank lines, lists and code fences inside the alert by prefixing each line with the blockquote marker. [GitHub Markdown alerts](https://docs.github.com/en/get-started/writing-on-github/getting-started-with-writing-and-formatting-on-github/basic-writing-and-formatting-syntax#alerts)

## Stage 001

1. [Project Foundation](001_1_project-foundation.md)
2. [Remove the application health check](001_2_remove-health-check.md)
3. [Align the Go module with origin](001_3_go-module-origin.md)
4. [Format and order the AI logs](001_4_format-ai-logs.md)

## Stage 003

1. [Database and data access foundation](003_1_database-data-access-foundation.md)
2. [Foundation refactoring and architecture alignment](003_2_foundation-refactoring.md)
3. [Engineering standards and tooling consolidation](003_3_engineering-standards-tooling.md)

## Stage 004

1. [Frontend UI foundation](004_1_frontend-ui-foundation.md)
2. [Minor UI polish](004_2_minor-ui-polish.md)

## Stage 005

1. [Catalog and homepage vertical slice](005_1_catalog-homepage.md)
2. [Final review corrections](005_2_final-review-corrections.md)

## Stage 006

1. [Search, filtering and sorting](006_1_search-filtering-sorting.md)
2. [Filter UX refinement](006_2_filter-ux-refinement.md)
3. [Final UI polish](006_3_final-ui-polish.md)
4. [Price validation](006_4_price-validation.md)
5. [Price input and pagination corrections](006_5_price-input-pagination-corrections.md)
6. [Sort alignment and cursors](006_6_sort-alignment-and-cursors.md)
7. [SearchCombobox refactor](006_7_search-combobox-refactor.md)

## Stage 007

1. [Product details and seller offers](007_1_product-details-seller-offers.md)
2. [Product details visual refinement](007_2_product-details-visual-refinement.md)
3. [UI radius consistency](007_3_ui-radius-consistency.md)
4. [Navigation scroll behavior](007_4_navigation-scroll-behavior.md)
5. [Mobile catalog UX refinement](007_5_mobile-catalog-ux-refinement.md)
6. [Navigation active state bug fix](007_6_navigation-active-state.md)

## Stage 008

1. [Identity and authentication](008_1_identity-authentication.md)
2. [Authentication query optimization](008_2_authentication-query-optimization.md)

## Stage 009

1. [Shopping cart](009_1_shopping-cart.md)
2. [Product card quick add to cart](009_2_product-card-quick-add-to-cart.md)
3. [Restore catalog rendering with older API responses](009_3_restore-catalog-rendering.md)
4. [Enable Quick Add on the running local app](009_4_enable-local-quick-add.md)
5. [Cart-aware purchase controls and UI refinement](009_5_cart-aware-purchase-controls.md)

## Stage 010

1. [Checkout and orders](010_1_checkout-and-orders.md)
2. [Checkout and orders visual refinement](010_2_checkout-and-orders-visual-refinement.md)
3. [Account dropdown refinement](010_3_account-dropdown-refinement.md)

## Stage 011

1. [Neon demo database and Render preparation](011_1_neon-demo-database-provisioning.md)
2. [Neon PostgreSQL connection compatibility](011_2_neon-postgresql-connection-compatibility.md)

## Stage 012

1. [Production QA and bug fixes](012_1_production-qa-and-bug-fixes.md)

## Export and review

If a prior session is unavailable here, open the original conversation in the client where it took place and export the complete conversation. Save the Markdown export as a separate session file in this directory. If the client supplies only a native transcript or structured export, transfer every user and assistant message verbatim in its original order, including planning and corrections. An original conversation link is also acceptable for assignment submission if reviewers can open it and the author has reviewed it for secrets.

Review each transcript before publishing. Remove sensitive values only when required and document the redaction and any unavailable history in the engineering report. Use a permitted private submission method if a complete transcript cannot be shared publicly.
