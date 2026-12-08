# Task 009.2 — Product Card Quick Add to Cart

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:7972 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/src/shared/i18n/locales/en/shell.ts
>
> ## Open tabs:
> - shell.ts: frontend/src/shared/i18n/locales/en/shell.ts
> - MarketplaceHeader.tsx: frontend/src/widgets/marketplace-header/MarketplaceHeader.tsx
> - cart.ts: frontend/src/shared/i18n/locales/en/cart.ts
> - CartRow.types.ts: frontend/src/pages/cart/CartRow.types.ts
> - cart-operations.ts: frontend/src/features/cart/cart-operations.ts
> </external_ide_context>

<!-- native-message:7973 -->

## User

> [!TIP]
> # Task 009.2 — Product Card Quick Add to Cart
>
> Add a direct Add to cart action to existing ProductCards without requiring navigation to the product-details page.
>
> ## UI
>
> - Place a compact yellow shopping-cart icon button in the upper-right corner of the product artwork.
> - Keep the button visible at all times, not only on hover.
> - Reuse the existing cart SVG icon, design tokens and 5px border radius.
> - Support both desktop and mobile product-card layouts.
> - Preserve accessible labels, keyboard focus and appropriate mobile touch targets.
> - Prevent cart-button interaction from triggering product-details navigation.
> - Use valid HTML semantics. Do not nest a button inside a product navigation link.
> - Provide pending, success and error feedback. Temporarily replace the cart icon with a checkmark after confirmed success.
> - Hide the action for sold-out products.
>
> Apply this consistently to homepage collections, catalog results and search results using the existing shared ProductCard.
>
> ## Business logic
>
> Quick add must add one unit of the cheapest currently displayed purchasable offer using its actual offerId.
>
>
>
> Inspect the existing ProductSummary and pricing projections. If necessary, extend the summary contract with a nullable lowestPricedOfferId derived from the same authoritative pricing calculation as the displayed minimum price.
>
>
>
> Ensure deterministic selection when multiple offers share the minimum price.
>
>
>
> Do not fetch complete product details for each quick-add interaction.
>
>
>
> Reuse the existing guest and authenticated cart mutation mechanisms, including quantity limits, stock validation, idempotency, pending-operation handling and header counter updates.
>
>
>
> Never silently substitute another seller if the displayed offer becomes unavailable.
>
>
>
> Do not duplicate cart business logic or introduce additional global state.
>
>
>
> Preserve FSD dependency direction. Compose the cart action through the appropriate feature or widget boundary rather than importing a higher-level cart feature into the product entity.
>
> ## Verification
>
> Verify guest and authenticated quick add, repeated additions, sold-out products, stale availability, quantity limits, keyboard interaction, mobile layouts and product-card navigation.
>
>
>
> Check pricing and offer-ID consistency across homepage, catalog and search.
>
>
>
> Verify that quick add does not trigger an unnecessary product-details or authentication request.
>
>
>
> Run all applicable frontend and backend quality checks, update the affected contracts and documentation, and append the implementation report and available AI transcript.
>
>
>
> Keep the implementation focused. Do not proceed to checkout.
>

<!-- native-message:7976 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll trace how product cards receive their displayed price, then wire quick add through the existing cart feature and verify that it uses the matching offer ID.

<!-- native-message:8098 -->

## Assistant · progress

> [!IMPORTANT]
> The pricing projection now returns the displayed price and offer ID together, with the lowest UUID breaking equal-price ties. I’m checking that quick add preserves card navigation and rejects a stale offer without choosing another seller.

<!-- native-message:8153 -->

## Assistant

> [!IMPORTANT]
> Product cards on the homepage, catalog and search results now have an always-visible yellow Quick Add button. It works with touch and keyboard, keeps product navigation separate, and briefly shows a checkmark after success. Sold-out cards omit the button.
>
> Quick Add sends the exact offer shown on the card. Equal prices use the lowest offer UUID as the tie-breaker. If that offer becomes unavailable, the cart rejects the addition and shows an error without switching sellers.
>
> All six frontend checks passed, including 63 tests. Go, sqlc, and PostgreSQL integration and race checks passed. Live Chromium verification covered guest and signed-in adds, repeated additions, quantity limits, stale stock and mobile layout. Quick Add triggered no extra product-detail or authentication requests.
>
> Apply migration 013 and reapply the runtime grants before starting the updated backend. Verification used disposable PostgreSQL. No commits were created.
>
> [Upgrade instructions](D:/Projects/Internship/Marketplace_Eneba/backend/README.md#shopping-cart-upgrade) · [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md) · [AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/009_2_product-card-quick-add-to-cart.md)
