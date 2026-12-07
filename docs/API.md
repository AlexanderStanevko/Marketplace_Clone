# REST API contract (v1)

[OpenAPI](../contracts/openapi.yaml) describes the implemented HTTP surface. Unregistered paths use the existing safe JSON error envelope and server-generated request ID. The [live error registry](../contracts/error-codes.json) includes only implemented codes. Add code, status and localized mapping together when implementing an endpoint.

## Implemented marketplace reads

- `GET /api/v1/products?page=1&pageSize=12` returns `{items, page, pageSize, hasNext}`. Pages are one-based integers from 1 through 10,000. Page sizes are integers from 1 through 48. Only the two named parameters are accepted, each at most once. Entries sort by variant creation time descending, then ID descending. An out-of-range result within the accepted page bound returns an empty array. `hasNext` uses one lookahead row within the accepted page bound.
- `GET /api/v1/homepage` returns `{sections}` in database `(sort_order, id)` order. Each section has `id`, `code`, `type`, `titleKey` (nullable), `status` and `items`. For `HERO_BANNERS`, items have `id`, `title`, nullable `description`, `imagePath` and `targetPath`. The three product section types use the same ProductSummary contract as catalog. `ready` means the provider succeeded, including an empty array. `unavailable` means the provider failed and its items array is empty. Invalid or unreadable section configuration fails the endpoint; individual provider failures leave other sections intact.

ProductSummary contains `id`, `slug`, `catalogItemId`, `catalogItemSlug`, `name`, `type`, `imagePath`, nullable `imageAlt`, `platform` and `region` (each with `code` and `name`), `available`, nullable `price`, nullable `referencePrice`, and nullable `discountPercent`. Money has `amountMinor` and `currency` (EUR). For a visible variant without purchasable stock, availability is false and all price and discount fields are null. A positive, matching reference is comparable only when it exceeds the current price. Discounts display the integer floor. The Deals threshold uses integer arithmetic and ranking compares the unrounded ratio, with ascending product ID as the tie-breaker.

Catalog work takes at most the lesser of `DATABASE_QUERY_TIMEOUT` and four seconds. Homepage has a four-second total deadline. Its configuration and providers each receive the earlier of the configured database deadline and the remaining request deadline, including connection pool acquisition. A provider timeout preserves completed sections, and sections that cannot start within the budget are unavailable.

The public error envelope uses `INVALID_QUERY` (400) for invalid query strings and `SERVICE_UNAVAILABLE` (503) for an unconfigured database or an unavailable catalog/configuration read. Existing internal and unknown-resource errors retain their contracts.

## Planned endpoints

Paths are relative to `/api/v1`. Use JSON, UUID identifiers, UTC instants and integer minor units with an explicit currency. The error envelope carries a stable code, safe message, structured details and request ID. Client localization uses the code. Authentication derives ownership from the validated session, and authenticated mutations require configured Origin and session-bound CSRF checks.

| Method | Path | Planned behavior |
|---|---|---|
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
