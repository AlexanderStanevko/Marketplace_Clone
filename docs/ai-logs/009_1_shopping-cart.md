# Task 009 — Shopping Cart

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:7496 -->

## User

> [!TIP]
> \# Task 009 — Shopping Cart\
> \
> \## Objective\
> \
> Implement the complete guest and authenticated shopping-cart vertical slice, including guest-to-account merge, current pricing, availability, quantity management and header integration.\
> \
> Tasks 001–008 are accepted. Preserve all existing functionality.\
> \
> \## 1. Specifications and engineering standards\
> \
> Read AGENTS.md and the relevant project documentation.\
> \
> Use Sections 9, 10.5 and 17.4 of DOMAIN_DESIGN_ROADMAP.md as the authoritative cart specification, together with API.md, DATABASE.md, DESIGN_SYSTEM.md and ENGINEERING_STANDARDS.md.\
> \
> Reuse the existing carts, cart_items and idempotency_records tables.\
> \
> All approved engineering standards remain mandatory, including FSD, modular monolith boundaries, strict typing, semantic constants, SQL source ownership, input validation, localization and the 150-line limit.\
> \
> Keep the implementation focused. Avoid speculative abstractions, unrelated refactoring and unnecessary dependencies.\
> \
> \## 2. Cart invariants\
> \
> \- Cart positions reference offerId, not productId.\
> \- Adding the same offer increases its existing quantity.\
> \- Different sellers' offers remain separate positions.\
> \- Never silently substitute another seller.\
> \- Enforce limits of 1–10 units per offer, 50 distinct offers and 100 total units.\
> \- Use current server-derived prices and integer minor units.\
> \- Preserve the original account-line price_at_add_minor snapshot.\
> \- Never reserve, allocate or modify digital keys through cart operations.\
> \- Preserve unavailable existing positions and permit reductions or removal.\
> \- Exclude unavailable positions from the purchasable subtotal.\
> \
> Reuse the established marketplace eligibility rules and deterministic availability precedence.\
> \
> \## 3. Backend API\
> \
> Implement the existing planned endpoints:\
> \
> \- POST \`/api/v1/cart/preview\`\
> \- GET \`/api/v1/cart\`\
> \- POST \`/api/v1/cart/items\`\
> \- PATCH \`/api/v1/cart/items/{offerId}\`\
> \- DELETE \`/api/v1/cart/items/{offerId}\`\
> \- DELETE \`/api/v1/cart/items\`\
> \- POST \`/api/v1/cart/merge\`\
> \
> Document exact request and response DTOs in OpenAPI.\
> \
> Preview is public, bounded, batched and read-only. It must not create carts or modify inventory.\
> \
> All account operations derive ownership from the validated session. Authenticated mutations require existing Origin and CSRF protection.\
> \
> Use strict request validation, bounded bodies and arrays, valid UUIDs, integral quantities and duplicate-offer rejection.\
> \
> Return authoritative cart state containing product and seller display information, quantity, current price, initial price where applicable, price changes, availability, totals and cart version.\
> \
> Avoid N+1 queries.\
> \
> \## 4. Persistence and concurrency\
> \
> Implement the Cart module using existing Go, pgx and sqlc conventions.\
> \
> Create account carts lazily. Reading a missing cart must return a logical empty cart without writing to PostgreSQL.\
> \
> Serialize account-cart mutations using the cart row lock.\
> \
> Handle concurrent first-cart creation safely.\
> \
> Follow the approved global lock order and transaction-scoped repository rules in Section 17.4.\
> \
> Enforce quantity and stock rules inside the transaction. Increment cart version only for actual content changes.\
> \
> Preserve compatibility with the future checkout locking protocol.\
> \
> Extend runtime privileges narrowly. Never expose raw digital keys or unrestricted identity data.\
> \
> Preserve existing migrations 001–011. Add only justified forward migrations.\
> \
> \## 5. Idempotency\
> \
> Implement shared durable idempotency support for CART_ADD and CART_MERGE using the existing idempotency_records table.\
> \
> Follow Sections 10.5 and 17.4:\
> \
> \- Scope by authenticated buyer, operation and UUID key.\
> \- Hash the validated canonical request.\
> \- Claim and persist the outcome atomically with the mutation.\
> \- Replay the recorded result for identical requests.\
> \- Reject changed payloads using the same key.\
> \- Handle concurrent duplicate requests safely.\
> \- Use the approved 24-hour retention.\
> \- Store bounded, versioned, non-secret response payloads.\
> \
> Authenticate and validate CSRF before replay.\
> \
> Do not overwrite newer cart cache data with an older replay response.\
> \
> Preserve the same key and payload during ambiguous-result retries. Never silently create a new key for an unresolved operation.\
> \
> \## 6. Guest cart and merge\
> \
> Implement the approved small useSyncExternalStore-based guest store backed by versioned localStorage.\
> \
> Persist only offer IDs and quantities in the guest cart.\
> \
> Validate persisted data and handle storage errors, malformed data and cross-tab updates.\
> \
> Use one batched preview query for current product, seller, price and availability information.\
> \
> After successful registration or login, merge the guest cart into the authenticated cart.\
> \
> Process guest positions deterministically in offer UUID order.\
> \
> Preserve existing account quantities. Apply stock and cart limits only to newly added quantities.\
> \
> Return accepted and rejected quantities with explicit reasons.\
> \
> Implement the approved pending-operation lifecycle:\
> \
> \- Persist bounded account-scoped retry identity and canonical intent separately from the guest cart.\
> \- Preserve the pending snapshot after network failure.\
> \- Reuse the same idempotency key and payload.\
> \- Prevent conflicting edits and duplicate merges across tabs.\
> \- Clear only the confirmed processed guest snapshot.\
> \- Never replay one account's pending operation into another account.\
> \- Reconcile unresolved or expired operations before allowing a new mutation.\
> \
> Do not merge account-cart contents back into guest storage on logout.\
> \
> Preserve authentication loading and network-error states. Do not treat them as confirmed guest identity.\
> \
> \## 7. Frontend state and integration\
> \
> Expose a unified cart-facing interface while keeping guest and authenticated storage responsibilities separate.\
> \
> Use the existing TanStack Query client for preview and account-cart server state.\
> \
> Place private cart queries under the existing accountQueryNamespace and include the authenticated buyer identity in their keys.\
> \
> Preserve account cache cleanup, session synchronization and obsolete-request cancellation from Task 008.\
> \
> Use canonical query keys, targeted updates and an explicit freshness policy.\
> \
> Avoid unnecessary GET /cart, POST /cart/preview and GET /auth/me requests.\
> \
> Do not introduce a global CartContext, Redux, Zustand or duplicate server state.\
> \
> Enable Add to cart on the product-details page using the explicitly selected purchasable offer.\
> \
> Provide clear mutation feedback and prevent accidental repeated submissions.\
> \
> Enable the existing Cart header control and show the total selected quantity. Hide the indicator for an empty cart.\
> \
> Preserve Cart before Account in the header.\
> \
> \## 8. Shopping-cart page\
> \
> Implement \`/cart\` using the existing appropriate layout and design system.\
> \
> Include:\
> \
> \- Product artwork, name, platform and region.\
> \- Selected seller.\
> \- Current unit and line prices.\
> \- Quantity controls.\
> \- Availability and price-change information.\
> \- Individual removal and clear-all actions.\
> \- Order summary and purchasable subtotal.\
> \- Continue shopping navigation.\
> \- Empty, loading, error and unresolved-merge states.\
> \
> Use the existing desktop item-list and summary proportions and responsive stacked mobile layout.\
> \
> Preserve the 5px radius convention, semantic tokens, accessible controls and typed localization.\
> \
> Keep checkout unavailable until Task 010, with honest explanatory feedback. Do not simulate orders or payments.\
> \
> \## 9. Verification\
> \
> Add focused backend and frontend tests for:\
> \
> \- Guest persistence and batched preview.\
> \- Add, increase, decrease, remove and clear.\
> \- Lazy account-cart creation.\
> \- Ownership and CSRF enforcement.\
> \- Quantity and aggregate limits.\
> \- Current prices and unavailable positions.\
> \- Price snapshot preservation.\
> \- Cart version changes and no-op behavior.\
> \- Concurrent first additions and lost-update prevention.\
> \- Concurrent idempotency requests, conflicts and replay.\
> \- Partial merge and rejected quantities.\
> \- Network failure, reload and retry after ambiguous merge.\
> \- Cross-tab synchronization and account switching.\
> \- Logout without private-data leakage.\
> \- No inventory mutation.\
> \- Header quantity updates and request counts.\
> \
> Run all applicable Go, sqlc, PostgreSQL integration, race and six frontend quality checks.\
> \
> Use the protected disposable database workflow. Do not reset the user's persistent database.\
> \
> Perform live Chromium verification against the real backend and PostgreSQL, including guest-to-account merge and responsive layouts.\
> \
> Capture representative screenshots at 390, 768, 1440 and 1920px.\
> \
> Update OpenAPI, error-code contracts, relevant documentation, IMPLEMENTATION_REPORT.md and the available native AI transcript.\
> \
> Document local migration or runtime-grant requirements and actual remaining limitations.\
> \
> \## Out of scope\
> \
> Checkout quotes, payment simulation, order creation, inventory allocation, purchased keys, coupons, promotions, fees, wishlist and unrelated infrastructure.\
> \
> Do not create Git commits.\
> \
> Stop after Task 009 for independent review.
>

<!-- native-message:7499 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the approved cart and replay rules, then inspect the database, auth and product-page code so the cart can reuse the existing security and pricing boundaries.

<!-- native-message:7598 -->

## Assistant · progress

> [!IMPORTANT]
> The cart API now uses the existing offer and stock projections. I’m wiring the browser retry flow so an interrupted add or merge can reuse its original key and payload without affecting another account.

<!-- native-message:7814 -->

## Assistant · progress

> [!IMPORTANT]
> The PostgreSQL tests passed for concurrent first adds, partial merge, price snapshots and replay. I’m now testing the browser flow where the database commits a merge but the response is lost, including reload and account switching before retry.

<!-- native-message:7942 -->

## Assistant · progress

> [!IMPORTANT]
> Chromium recovered the lost merge response with the original retry key and payload. The cart showed the correct quantity after reload, and the other account could not retry the pending operation. I’ve captured the four required viewport sizes and am rerunning the browser checks against the final build.

<!-- native-message:7965 -->

## Assistant

> [!IMPORTANT]
> Task 009 is complete and ready for review. Guest and signed-in buyers can add a specific seller’s offer, change quantities, remove items and clear the cart. The cart shows current prices and stock, excludes unavailable items from the subtotal, and updates the header count. Checkout remains disabled for Task 010.
>
> **Verified:** All six frontend checks passed, including 62 tests. Go, sqlc, and the PostgreSQL 18.7 integration and race checks passed. Live Chromium verification recovered a merge after a lost response using the original retry key and payload, and confirmed that another account could not replay it. Screenshots cover 390, 768, 1440 and 1920px.
>
> **Local upgrade:** Apply migration 012 and reapply the runtime grants. Verification used disposable databases. Durable browser retries require a secure context, Web Locks and writable storage. No Git commits were created.
>
> [Upgrade instructions](D:/Projects/Internship/Marketplace_Eneba/backend/README.md#shopping-cart-upgrade) · [Screenshots](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-009/README.md) · [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md) · [AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/009_1_shopping-cart.md)
