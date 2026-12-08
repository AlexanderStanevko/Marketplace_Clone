# REST API contract (v1)

[OpenAPI](../contracts/openapi.yaml) describes the implemented HTTP surface. Unregistered paths use the existing safe JSON error envelope and server-generated request ID. The [live error registry](../contracts/error-codes.json) includes only implemented codes. Add code, status and localized mapping together when implementing an endpoint.

## Implemented marketplace reads

### Catalog and search

`GET /api/v1/products` returns `{items, page, pageSize, hasNext}`. Items are ProductSummary values. A page beyond the matching rows returns an empty array. `hasNext` reads one lookahead row and stays false at page 10,000. The legacy `page` and `pageSize` request works without changes.

| Parameter | Accepted values |
|---|---|
| `q` | Optional name query. Collapse Unicode whitespace to single spaces and trim. Preserve punctuation and Unicode characters. Valid UTF-8 only, no non-whitespace control characters, at most 100 Unicode code points after normalization. Blank is ordinary browsing. |
| `type` | Repeatable: `GAME`, `DLC`, `GIFT_CARD`, `SUBSCRIPTION`, `SOFTWARE`. |
| `platform`, `region`, `genre` | Repeatable lowercase reference codes, 1–50 ASCII characters, using letters/digits and single internal hyphens. Unknown well-formed codes match no rows in that dimension. |
| `minPrice`, `maxPrice` | Inclusive nonnegative integer EUR minor units, through 1,000,000,000. If both are given, minimum must be at most maximum. Price constraints exclude unavailable variants. |
| `availability` | `all` (default), `in-stock` or `sold-out`. Based on current purchase eligibility. |
| `sort` | `relevance`, `newest`, `name-asc`, `name-desc`, `price-asc` or `price-desc`. Default is relevance with a nonempty query and newest otherwise. Explicit relevance without a query uses newest. Price sorting places unavailable items last in both directions. |
| `page`, `pageSize` | Integers in 1–10,000 and 1–48, respectively. Defaults are 1 and 12. |

Dimensions combine with AND. Values within a dimension combine with OR. Each repeatable field accepts at most eight occurrences, including duplicates. Accepted duplicate selections collapse. Scalar duplicates, unsupported parameters and malformed values return `INVALID_QUERY`. The raw query string is limited to 4,096 bytes. Numeric inputs accept ASCII digits only. Unfiltered newest order uses creation time descending, followed by UUID descending. Name sorts use database-lowercased variant name. All orderings end with UUID descending.

Search checks catalog-item and variant names and takes the strongest match. Exact, prefix, substring and fuzzy matches rank in that order. One- and two-character queries are restricted to prefixes, with exact matches first. Longer searches use literal substring matching and `pg_trgm` similarity at 0.30. Within a class, the higher trigram similarity ranks first. LIKE metacharacters and its escape character are literal user input.

`GET /api/v1/search/suggestions?q=…` accepts only `q` under the same policy and returns `{items}` with up to eight ProductSummary values in catalog relevance order. Blank and unmatched queries return an empty array. Suggestions have no catalog filter dependency.

`GET /api/v1/products/filters` accepts no query parameters and returns `{types, platforms, regions, genres}`. Types are the five supported enum values. Other entries have `{code, name}`, ordered by code with at most 128 entries per dimension. Platforms and regions must be active. A genre must be attached to a visible catalog item with a visible variant. There are no facet counts.

### Product details

`GET /api/v1/products/{slug}` accepts a lowercase hyphen-separated slug of 1–180 ASCII characters and no query parameters. The literal `filters` belongs to the filter-options route and is reserved for catalog authoring. Malformed input returns `INVALID_QUERY` (400). Missing and nonpublic variants both return `NOT_FOUND` (404). An unavailable or timed-out database returns `SERVICE_UNAVAILABLE` (503), and unexpected internal failures return `INTERNAL_ERROR` (500). The detail read has the same deadline as catalog reads.

The aggregate response contains `product` (the existing ProductSummary), `description` (catalog-item plain text), `characteristics`, `genres`, `artwork`, `variants`, `hasMoreVariants`, `offers` and `hasMoreOffers`. All fields are present.

| Field | Shape and policy |
|---|---|
| `characteristics` | `{edition, game, giftCard, subscription}`. Each is explicitly nullable when inapplicable. `game` has `developer`, `publisher` and nullable calendar-date `releaseDate` (`YYYY-MM-DD`). GAME requires game metadata and edition. DLC requires edition and may have game metadata. GIFT_CARD has `giftCard: {faceValueMinor, currency}` with EUR or USD denomination. SUBSCRIPTION has `subscription: {duration, unit}` with DAY, MONTH or YEAR. SOFTWARE has no specialized fields. |
| `genres` and `artwork` | Up to 32 references `{code, name}` ordered by code. Up to eight supplementary images `{id, path, alt, type}` in display order, with safe local paths and nullable alt text. The cover is already in ProductSummary. Collections may be empty. |
| `variants` | Up to 32 visible siblings, including sold-out variants, excluding the current variant and reserved paths. Ordered by creation time and UUID descending. Each has `id, slug, name, platform, region, edition, giftCard, subscription`. `hasMoreVariants` signals omitted links. |
| `offers` | Up to 32 active offers from active sellers. Each has `id`, `seller: {id, name, positiveFeedback, totalFeedback, positivePercent}`, `price` (EUR Money), `availableQuantity` and `purchasable`. Percent uses integer half-up rounding and is null when there is no feedback. Zero stock is retained. Purchasable offers come first, then price ascending and offer UUID ascending. `hasMoreOffers` signals truncation. |

ProductSummary pricing and the offer list share a read snapshot. Availability is observed at read time. Cart and checkout must revalidate it before purchase.

### Homepage

- `GET /api/v1/homepage` returns `{sections}` in database `(sort_order, id)` order. Each section has `id`, `code`, `type`, `titleKey` (nullable), `status` and `items`. For `HERO_BANNERS`, items have `id`, `title`, nullable `description`, `imagePath` and `targetPath`. The three product section types use the same ProductSummary contract as catalog. `ready` means the provider succeeded, including an empty array. `unavailable` means the provider failed and its items array is empty. Invalid or unreadable section configuration fails the endpoint; individual provider failures leave other sections intact.

ProductSummary contains `id`, `slug`, `catalogItemId`, `catalogItemSlug`, `name`, `type`, `imagePath`, nullable `imageAlt`, `platform` and `region` (each with `code` and `name`), `available`, nullable `price`, nullable `referencePrice`, and nullable `discountPercent`. Money has `amountMinor` and `currency` (EUR). For a visible variant without purchasable stock, availability is false and all price and discount fields are null. A positive, matching reference is comparable only when it exceeds the current price. Discounts display the integer floor. The Deals threshold uses integer arithmetic and ranking compares the unrounded ratio, with ascending product ID as the tie-breaker.

Catalog, product details, suggestions and filter options take at most the lesser of `DATABASE_QUERY_TIMEOUT` and four seconds. Homepage has a four-second total deadline. Its configuration and providers each receive the earlier of the configured database deadline and the remaining request deadline, including connection pool acquisition. A provider timeout preserves completed sections, and sections that cannot start within the budget are unavailable.

The public error envelope uses `INVALID_QUERY` (400) for invalid query strings and `SERVICE_UNAVAILABLE` (503) for an unconfigured database or an unavailable catalog/configuration read. Existing internal and unknown-resource errors retain their contracts.

## Buyer authentication

| Method and path | Request | Success |
|---|---|---|
| POST `/api/v1/auth/register` | `{email, displayName, password}` | 201 with a new session cookie and `{user, csrfToken}` |
| POST `/api/v1/auth/login` | `{email, password}` | 200 with a fresh session cookie and `{user, csrfToken}` |
| GET `/api/v1/auth/me` | Active session cookie | 200 with `{user, csrfToken}` |
| POST `/api/v1/auth/logout` | Active session cookie and `X-CSRF-Token`, empty body | 204 with an expired session cookie |

The user projection contains `id`, canonical `email` and `displayName`. POST requires the exact configured `Origin` header. Registration and login accept exactly one UTF-8 JSON object up to 8192 bytes and reject unexpected, duplicate and case-aliased fields. The confirmation password is client-side only. Auth responses use `Cache-Control: no-store`. No endpoint accepts query parameters.

The public [error registry](../contracts/error-codes.json) distinguishes malformed input, generic invalid credentials, missing or invalid sessions, failed Origin or CSRF verification, unavailable registration, rate limits and service failures. Expired, revoked and inactive-account sessions all return `AUTHENTICATION_REQUIRED`.

## Shopping cart

| Method | Path | Request | Successful response |
|---|---|---|---|
| POST | `/api/v1/cart/preview` | `{items: [{offerId, quantity}]}` | 200 with a public cart projection |
| GET | `/api/v1/cart` | Authenticated session | 200 with current owner cart |
| POST | `/api/v1/cart/items` | `{offerId, quantity}` and `Idempotency-Key` | 200 with operation outcome and current owner cart |
| PATCH | `/api/v1/cart/items/{offerId}` | `{quantity}` | 200 with current owner cart |
| DELETE | `/api/v1/cart/items/{offerId}` | Empty body | 200 with current owner cart |
| DELETE | `/api/v1/cart/items` | Empty body | 200 with current owner cart |
| POST | `/api/v1/cart/merge` | Nonempty `{items: [{offerId, quantity}]}` and `Idempotency-Key` | 200 with per-offer results and current owner cart |

Cart endpoints accept no query parameters. JSON must use UTF-8, fit within 8,192 bytes and contain exactly the documented fields with integral quantities. UUIDs are case-insensitive on input and normalized before duplicate checks and hashing. Arrays allow up to 50 distinct offers and 100 total units. Every account mutation requires the exact trusted Origin, an authenticated session and its CSRF header. No payload supplies buyer identity or pricing.

The cart projection includes `ownerId`, `items`, `quantity`, `version`, `currency` and `subtotalMinor`. Public preview uses null owner and initial price, with version zero. Account GET returns a logical empty version-zero cart if absent. Each line contains its offer, quantity, nullable public product and seller data, nullable current and initial unit prices, a nullable line total, a price-change flag, stock and availability. Nonpublic product metadata is withheld. Prices are EUR minor units. A purchasable subtotal includes only lines fully available at their selected quantities.

Both idempotent operations return `{cart, appliedVersion, merge, replayed}`. The stored result preserves the original applied version and merge decisions, including per-offer accepted and rejected quantities and a reason when partially or wholly rejected. On replay, the separately read cart is the current state and may have advanced beyond the operation version. A different payload conflicts. An expired record refuses replay. A missing line on PATCH returns 404. Limit and unavailable additions, replay conflicts and expired replays return 409 with distinct codes. See the [exact OpenAPI schemas](../contracts/openapi.yaml).

## Checkout and orders

Paths are relative to `/api/v1`. Use JSON, UUID identifiers, UTC instants and integer minor units with an explicit currency. The error envelope carries a stable code, safe message, structured details and request ID. Client localization uses the code. Authentication derives ownership from the validated session, and authenticated mutations require configured Origin and session-bound CSRF checks.

| Method | Path | Request | Successful response data |
|---|---|---|
| POST | `/checkout/quote` | Exact JSON object `{}` | `{quoteToken, expiresAt, cartVersion, totalMinor, currency, items}` |
| POST | `/checkout/confirm` | `{quoteToken, paymentSimulation}` and UUID `Idempotency-Key` | Order receipt |
| GET | `/orders` | Optional singular UUID `before` cursor | `{items, nextCursor}`, up to 20 order cards, newest first |
| GET | `/orders/{orderId}` | UUID path ID | `{order, items}` with historical snapshots |
| GET | `/orders/{orderId}/keys` | UUID path ID | `[{id, lineId, value}]` for explicitly revealed purchased keys |

These endpoints require a buyer session. Each successful response uses `{ownerId, data}` and `Cache-Control: no-store`. POSTs require the existing Origin and CSRF checks. Query parameters are accepted only on order history. History uses a deterministic descending purchase timestamp and UUID cursor. An unknown or foreign cursor yields an empty page. Missing and foreign order identifiers return the same `NOT_FOUND` error.

Quotes expire after five minutes. Each line contains its offer ID, selected quantity, EUR unit price in minor units, product name and seller. Confirmation accepts only the opaque quote and `SUCCESS` or `DECLINE`. A receipt contains `id`, a decimal string `orderNumber`, `totalMinor`, `currency`, `status` and `createdAt`. Order details include historical product name/type, seller, platform, region, quantity and unit and line prices. [OpenAPI](../contracts/openapi.yaml)

Each history card extends the receipt with `totalQuantity`, `lineCount` and `preview`. The preview contains up to three lines in UUID order, with `id`, historical `productName` and nullable `imageUrl`. Order details also include nullable `imageUrl` per line. Artwork is the current local catalog cover reached through the historical offer. The API returns null when a safe cover is unavailable. Commercial history remains readable without artwork or active offers. Confirmation and replay receipts retain their original format. [OpenAPI](../contracts/openapi.yaml)

## Pricing and availability

Products are catalog-item variants. Filter by type, platform, region, genre and lowest currently purchasable price. An unavailable variant has a null minimum price. Catalog search matches catalog and variant names, prioritizes exact/prefix/substring before bounded fuzzy matching, and uses prefix only for 1–2 character queries.

Product summaries carry `lowestPricedOfferId` alongside the minimum price. Both come from the same active, in-stock offer for the visible variant. Equal prices use the lowest offer UUID. Both fields are null when there is no purchasable offer. Homepage, catalog, search suggestions and product details share that projection. Product-card quick add sends the displayed offer ID through the existing cart flow. The cart revalidates the specific offer at submission time.

`lowestPricedOfferAvailableQuantity` reports the number of available keys for the same winning offer in the same SQL snapshot. The value is null when no offer can be purchased. It measures total inventory at read time. Cart contents never reserve or consume inventory.

Older summaries without an offer ID still render and omit Quick Add. If an older API supplies the offer ID without its quantity, Quick Add stays disabled until the current API supplies stock. Any supplied stock must be a positive safe integer paired with the winning offer, or null when no offer can be purchased.

Cart read models show current offer price, selected quantity, available quantity and price changes from the account line's initial price snapshot. Exclude unavailable lines from the purchasable subtotal and block confirmation while any line is invalid. The issue precedence is missing offer, unpublished/inactive-reference product, inactive seller, inactive offer, no stock, insufficient stock, then available. Keep unavailable lines editable for reductions or removal. Limits are 1–10 per offer, 50 distinct offers and 100 total units.

## Checkout and replay

Quote confirmation rechecks every line, including price decreases, under the shared lock protocol. Successful checkout commits a COMPLETED order, immutable quantity-based snapshots, a simulated successful payment and SOLD key assignments in one transaction. Decline preserves cart and inventory. The same canonical request and UUID retry key replay the recorded result within its retention window. The same key with changed input conflicts. Shared replay scoping is buyer, operation and key, with 24 hours for cart operations and seven days for checkout. Key values never appear in ordinary order responses, replay payloads or public catalog/offer queries.

Quote and confirmation share the lesser of the database query deadline and four seconds, including pool acquisition and session checks. Buyers must request a new quote after a changed cart, changed price, unavailable offer, insufficient stock or expiration. Those conflicts use HTTP 409. Invalid quote tokens return 400, simulated declines return 422 and temporarily unavailable operations return 503. A committed replay takes precedence over current cart and quote validity checks after authentication and CSRF. [Public error codes](../contracts/error-codes.json)
