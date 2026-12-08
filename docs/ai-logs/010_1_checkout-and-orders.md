# Task 010 — Checkout and Orders

Source: native Codex session archive. User and assistant message text is reproduced in chronological order.

<!-- native-message:8617 -->

## User

> [!TIP]
> <external_ide_context># Context from my IDE setup:
>
> ## Active file: frontend/scripts/verify-quick-add-browser.mjs
>
> ## Open tabs:
> - verify-quick-add-browser.mjs: frontend/scripts/verify-quick-add-browser.mjs
> - verify-product-detail-browser.mjs: frontend/scripts/verify-product-detail-browser.mjs
> - HomepageSections.tsx: frontend/src/widgets/homepage-sections/HomepageSections.tsx
> </external_ide_context>

<!-- native-message:8619 -->

## User

> [!TIP]
> \# Task 010 — Checkout & Orders\
> \
> \## Objective\
> \
> Complete the marketplace purchase lifecycle: authenticated checkout, signed quote, simulated payment, atomic digital-key allocation, order history and secure key retrieval.\
> \
> Tasks 001–009 are accepted.\
> \
> Follow Sections 10 and 17.4 of DOMAIN_DESIGN_ROADMAP.md, the existing API contracts, AGENTS.md and all approved engineering standards.\
> \
> Keep implementation focused, readable and proportionate to the assignment.\
> \
> \## 1. Checkout readiness\
> \
> Enable Continue to checkout in the existing cart.\
> \
> \- Require a nonempty, fully purchasable cart.\
> \- Redirect guests to authentication and return them to checkout after confirmed guest-cart merge.\
> \- Resolve pending or uncertain cart operations before checkout.\
> \- Refresh authoritative cart state before issuing a quote.\
> \- Never silently exclude unavailable items from the purchase.\
> \
> Address the remaining Task 009 review findings:\
> \
> \- C01: Respect aggregate cart limits in CartRow quantity controls.\
> \- C02: Refresh affected product availability after stale-offer rejection.\
> \- C03: Reconcile uncertain PATCH/DELETE results before checkout.\
> \
> Preserve all existing cart, authentication and Quick Add behavior.\
> \
> \## 2. Backend API\
> \
> Implement the agreed endpoints:\
> \
> \- POST \`/api/v1/checkout/quote\`\
> \- POST \`/api/v1/checkout/confirm\`\
> \- GET \`/api/v1/orders\`\
> \- GET \`/api/v1/orders/{orderId}\`\
> \- GET \`/api/v1/orders/{orderId}/keys\`\
> \
> Require authenticated ownership for all endpoints and existing Origin/CSRF protection for POST requests.\
> \
> Use strict request validation, bounded payloads, stable error codes, integer minor units and explicit currencies.\
> \
> Reuse the existing Go modular monolith, sqlc, transaction infrastructure, authentication middleware and database configuration.\
> \
> Do not accept client-supplied prices, totals, quantities or buyer identifiers for checkout confirmation.\
> \
> \## 3. Signed checkout quote\
> \
> Implement a stateless, versioned, purpose-bound HMAC-SHA256 quote using a separate configured secret.\
> \
> The quote must bind:\
> \
> \- Unique quote ID.\
> \- Authenticated buyer ID.\
> \- Cart ID and version.\
> \- Canonically ordered offer IDs, quantities and unit prices.\
> \- Total and currency.\
> \- Issue and expiration timestamps.\
> \
> Lifetime: five minutes.\
> \
> Use strict token size, encoding, signature and payload validation.\
> \
> The quote is not a reservation. Revalidate cart contents, eligibility, prices and stock during confirmation.\
> \
> Reject both price increases and decreases until the buyer reviews and confirms a new quote.\
> \
> Keep the signing secret outside source control. Document configuration and restart behavior.\
> \
> Do not create a quote table.\
> \
> \## 4. Atomic checkout transaction\
> \
> Use READ COMMITTED and the approved global lock order:\
> \
> Idempotency record → user → cart → catalog items → platforms → regions → products → sellers → offers → digital keys.\
> \
> Acquire locks in stable ID order.\
> \
> Reuse shared locks for checked facts and exclusive locks for cart, offer serialization and inventory allocation.\
> \
> Revalidate commercial facts and stock in fresh statements after acquiring the relevant locks.\
> \
> Select the required AVAILABLE keys from each exact offer using deterministic ordering and FOR UPDATE.\
> \
> Do not use SKIP LOCKED.\
> \
> For successful payment, atomically:\
> \
> 1\. Create a COMPLETED order.\
> 2\. Create immutable historical order-item snapshots.\
> 3\. Mark allocated keys SOLD and set sold_at.\
> 4\. Insert order_item_keys assignments.\
> 5\. Create one successful SIMULATED payment.\
> 6\. Clear the purchased cart and increment its version.\
> 7\. Persist the idempotency outcome.\
> 8\. Commit before returning success.\
> \
> Any technical failure must roll back the complete operation.\
> \
> Preserve bounded lock waits, request cancellation and transaction deadlines.\
> \
> Do not introduce reservations, partial fulfillment or external payment calls.\
> \
> \## 5. Payment simulation\
> \
> Support the agreed SUCCESS and DECLINE values.\
> \
> SUCCESS completes the entire purchase.\
> \
> DECLINE records only the terminal technical idempotency outcome. It must not create an order or payment, consume keys or modify the cart.\
> \
> Expose both outcomes clearly in the demo UI.\
> \
> Do not collect real payment credentials or simulate a real payment gateway.\
> \
> \## 6. Checkout idempotency\
> \
> Extend the existing shared durable idempotency mechanism with CHECKOUT operations.\
> \
> Use buyer ID, operation and UUID key as the scope.\
> \
> Retention: seven days.\
> \
> Reuse canonical request hashing and atomic claim/completion semantics.\
> \
> Authenticate and validate CSRF before replay.\
> \
> Replay a committed identical request before rechecking quote expiration or current cart contents.\
> \
> Reject changed payloads under the same key.\
> \
> Store only bounded, versioned, non-secret outcomes containing safe order metadata.\
> \
> Never include digital-key values in replay payloads.\
> \
> Preserve the exact confirmation key and payload during ambiguous-result retries. Never automatically create a new key for an unresolved purchase.\
> \
> Follow the approved transient, account-scoped checkout retry policy. Keep quote and confirmation credentials out of persistent browser storage.\
> \
> If retry identity is lost on reload, reconcile authoritative cart and order history before permitting another deliberate purchase. Do not treat uncertain reconciliation as proof that no purchase occurred.\
> \
> After a confirmed decline, a new deliberate payment attempt may use a new key.\
> \
> \## 7. Orders and digital keys\
> \
> Reuse the existing orders, order_items, payments and order_item_keys tables.\
> \
> Implement paginated, deterministic owner-scoped order history and order details.\
> \
> Return historical product, seller, platform, region, quantity, unit price, line total, purchase date and order status.\
> \
> Historical records must remain available after commercial records are deactivated or prices change.\
> \
> Return 404 for nonexistent or foreign orders.\
> \
> Expose purchased digital-key values only through the separate owner-checked keys endpoint.\
> \
> Use Cache-Control: no-store for key retrieval.\
> \
> Never expose keys through catalog, ordinary order responses, replay payloads, logs or persistent browser storage.\
> \
> Keep revealed values temporarily in memory. Clear them when closing the view, navigating away or changing accounts.\
> \
> Support explicit reveal and copy-to-clipboard actions.\
> \
> \## 8. Database access\
> \
> Preserve migrations 001–013 and existing table definitions unless a narrowly justified forward migration is necessary.\
> \
> Extend restricted runtime privileges only as required for checkout and owner-checked key retrieval.\
> \
> Prefer narrowly scoped database functions where appropriate rather than granting unrestricted access to raw inventory keys or historical records.\
> \
> Preserve terminal SOLD status and order-history immutability.\
> \
> Reuse existing indexes and validate representative allocation and order-history query plans.\
> \
> Extend bounded idempotency cleanup to account for checkout retention.\
> \
> Do not reset or modify the user's persistent database during verification.\
> \
> \## 9. Frontend\
> \
> Implement CheckoutLayout and the necessary checkout, purchase-success, order-history and order-details pages.\
> \
> Preserve compact global search access.\
> \
> Use existing TanStack Query, account-scoped query keys, authentication lifecycle and FSD boundaries.\
> \
> Keep temporary quote and payment-selection state local.\
> \
> Display:\
> \
> \- Authoritative checkout summary.\
> \- Clearly labelled simulated payment.\
> \- SUCCESS / DECLINE selection.\
> \- Confirm purchase action.\
> \- Expired quote, changed price, changed cart and insufficient-stock states.\
> \- Pending and ambiguous-result recovery states.\
> \- Purchase confirmation.\
> \- Order history and purchased-key retrieval.\
> \
> Disable repeated confirmation while pending.\
> \
> Invalidate or update affected cart, order-history, catalog, homepage and product-detail data after confirmed purchase.\
> \
> Preserve cross-tab consistency and prevent stale account responses from leaking or replacing newer state.\
> \
> Add My orders to the authenticated Account menu.\
> \
> Reuse the existing purple/yellow design, semantic CSS tokens, 5px radius, accessible controls and responsive layouts.\
> \
> Do not add real payment forms, additional state libraries or unrelated UI frameworks.\
> \
> \## 10. Verification\
> \
> Verify all CHK-001–CHK-016 invariants from the approved roadmap.\
> \
> Include real PostgreSQL integration and concurrency tests covering:\
> \
> \- Successful multi-seller and multi-unit purchase.\
> \- Two buyers competing for the last available key.\
> \- Concurrent confirmation of the same request.\
> \- Lost successful response and replay after quote expiration.\
> \- Changed-payload and cross-account replay rejection.\
> \- Payment decline preserving cart and inventory.\
> \- Complete rollback after an injected transactional failure.\
> \- Price increases and decreases.\
> \- Cart changes and expired, malformed or foreign quotes.\
> \- Historical snapshot integrity.\
> \- Exact purchased-key assignment counts.\
> \- Foreign-order and foreign-key access rejection.\
> \- Restricted database privileges.\
> \
> Verify frontend checkout authentication, guest merge, quote renewal, decline/retry, uncertain results, account switching, key reveal/copy and responsive layouts.\
> \
> Run all applicable Go, sqlc, PostgreSQL integration, race and six frontend quality checks.\
> \
> Perform a complete live Chromium purchase flow against the real backend and PostgreSQL.\
> \
> Capture representative screenshots at 390, 768, 1440 and 1920px.\
> \
> Update OpenAPI, error-code contracts, relevant documentation, IMPLEMENTATION_REPORT.md and the available native AI transcript.\
> \
> Document local migration, runtime-grant and environment-variable requirements.\
> \
> \## Out of scope\
> \
> Real payments, refunds, commissions, discounts, seller management, key activation verification, inventory reservation and unrelated infrastructure.\
> \
> Do not introduce unnecessary dependencies or speculative abstractions.\
> \
> Do not create Git commits.\
> \
> Stop after Task 010 for independent review.
>

<!-- native-message:8622 -->

## Assistant · progress

> [!IMPORTANT]
> I’ll read the checkout invariants and inspect the cart, auth, and database code first. Then I’ll implement the purchase transaction and verify it against disposable PostgreSQL before wiring the full browser flow.

<!-- native-message:8711 -->

## Assistant · progress

> [!IMPORTANT]
> The checkout transaction is wired through shared durable replay and owner-scoped database functions. I’m now connecting the browser flow, including how it preserves the same confirmation after an uncertain result and waits for cart reconciliation before requesting a quote.

<!-- native-message:8933 -->

## Assistant · progress

> [!IMPORTANT]
> The cart and checkout screens are wired. I’m now testing two buyers competing for the last key, rollback after a payment-write failure, and browser recovery when a confirmation commits but its response is lost.

<!-- native-message:9289 -->

## Assistant · progress

> [!IMPORTANT]
> The PostgreSQL race suite and live Chromium purchase flow passed. Chromium confirmed that a lost successful response replayed the same confirmation, produced one order, and exposed the purchased key only after explicit reveal. I’m finishing the reviewer report and final regression checks.

<!-- native-message:9491 -->

## Assistant

> [!IMPORTANT]
> **Task 010 is complete and ready for independent review.**
>
> Checkout now uses five-minute signed quotes, simulated payments, and atomic digital-key allocation. Buyers can view their order history and explicitly reveal or copy purchased keys. Cart controls enforce aggregate quantity limits, refresh stale availability, and reconcile uncertain edits before checkout.
>
> **Verification passed.** PostgreSQL 18.7 integration and race tests covered last-key competition, rollback, duplicate confirmation, replay after expiry, and order ownership. All six frontend quality gates passed with 74 tests. Live Chromium verified guest merge, quote renewal, decline, lost-response retry, reload recovery, and key removal on account switch. The production build succeeded with a Vite chunk-size warning.
>
> To enable checkout locally, apply migration 014, reapply runtime grants, configure a separate `CHECKOUT_QUOTE_SECRET`, and restart the API. Verification used disposable databases. Changes remain uncommitted on `DEV`. [Upgrade instructions](D:/Projects/Internship/Marketplace_Eneba/backend/README.md#checkout-and-orders-upgrade)
>
> [Implementation report](D:/Projects/Internship/Marketplace_Eneba/docs/IMPLEMENTATION_REPORT.md:644) · [Screenshots at four widths](D:/Projects/Internship/Marketplace_Eneba/docs/screenshots/task-010/README.md) · [AI transcript](D:/Projects/Internship/Marketplace_Eneba/docs/ai-logs/010_1_checkout-and-orders.md)
