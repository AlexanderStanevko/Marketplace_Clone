# REST API contract (v1 draft)

The following marketplace routes are planned. [OpenAPI](../contracts/openapi.yaml) describes the implemented HTTP surface and has no named marketplace routes in Task 003. Unregistered paths use the existing safe JSON error envelope and server-generated request ID. The [live error registry](../contracts/error-codes.json) includes only implemented codes. Add code, status and localized mapping together when implementing an endpoint.

All planned paths are relative to `/api/v1`. Use JSON, UUID identifiers, UTC instants and integer minor units with an explicit currency. The error envelope carries a stable code, safe message, structured details and request ID. Client localization uses the code. Authentication derives ownership from the validated session, and authenticated mutations require configured Origin and session-bound CSRF checks.

| Method | Path | Planned behavior |
|---|---|---|
| GET | /homepage | Ordered configuration and independently supplied Hero Banners, Best Sellers, Deals and New Arrivals, with explicit provider failures |
| GET | /products | Paginated published variants and catalog-item metadata with shared price and availability |
| GET | /products/{slug} | Variant and active seller offers, including sold-out offers |
| GET | /search/suggestions | Bounded suggestions under the same name-search rules as catalog results |
| POST | /auth/register, /auth/login | Validate Origin, start an opaque session and return safe user and CSRF data |
| GET | /auth/me | Restore the session and its stable CSRF token |
| POST | /auth/logout | Revoke the current session |
| POST | /cart/preview | Read-only batched preview of guest offer IDs and quantities |
| GET | /cart | Owner's current cart, or a logical empty cart without a write |
| POST | /cart/items | Add quantities with a UUID Idempotency-Key |
| PATCH | /cart/items/{offerId} | Set an absolute positive quantity |
| DELETE | /cart/items/{offerId} | Remove one offer line |
| DELETE | /cart/items | Clear the cart |
| POST | /cart/merge | Idempotent additive guest merge with accepted and rejected quantities |
| POST | /checkout/quote | Authoritative five-minute signed quote bound to buyer, cart version and exact line facts |
| POST | /checkout/confirm | Confirm `quoteToken` with `paymentSimulation` set to `SUCCESS` or `DECLINE` and a UUID Idempotency-Key. Return safe order metadata on success. |
| GET | /orders, /orders/{orderId} | Owner-scoped history and snapshots without key contents |
| GET | /orders/{orderId}/keys | Separate owner-checked key retrieval with `Cache-Control: no-store` |

## Pricing and availability

Products are catalog-item variants. Filter by type, platform, region, genre and lowest currently purchasable price. An unavailable variant has a null minimum price. Catalog search matches catalog and variant names, prioritizes exact/prefix/substring before bounded fuzzy matching, and uses prefix only for 1–2 character queries.

Cart read models show current offer price, selected quantity, available quantity and price changes from the account line's initial price snapshot. Exclude unavailable lines from the purchasable subtotal and block confirmation while any line is invalid. The issue precedence is missing offer, unpublished/inactive-reference product, inactive seller, inactive offer, no stock, insufficient stock, then available. Keep unavailable lines editable for reductions or removal. Limits are 1–10 per offer, 50 distinct offers and 100 total units.

## Checkout and replay

Quote confirmation rechecks every line, including price decreases, under the shared lock protocol. Successful checkout commits a COMPLETED order, immutable quantity-based snapshots, a simulated successful payment and SOLD key assignments in one transaction. Decline preserves cart and inventory. The same canonical request and UUID retry key replay the recorded result within its retention window. The same key with changed input conflicts. Shared replay scoping is buyer, operation and key, with 24 hours for cart operations and seven days for checkout. Key values never appear in ordinary order responses, replay payloads or public catalog/offer queries.
