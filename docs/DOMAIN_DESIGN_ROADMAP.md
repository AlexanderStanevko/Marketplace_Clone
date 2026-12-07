# Domain Design & Implementation Roadmap

**Project:** Eneba Internship Assignment — Buyer-facing Marketplace  
**Revision:** 1.5 — 2026-12-04  
**Phase:** Task 002 — conceptual design complete; Task 003 implementation next

## 1. Purpose and document status

This document records the current domain-design discussions, agreed scope, working schema and implementation sequence. It is not a migration specification or evidence of implemented business functionality.

Status terminology:

- **Agreed:** explicitly accepted by the project owner in the design discussion.
- **Working proposal:** a concrete design to carry forward for review; not a final schema decision.
- **Pending:** requires a later domain discussion or verification.
- **Reported complete:** implementation/verification reported by the developer or coding agent, not independently re-tested in this design session.

Section 17 resolves earlier working proposals for the implementation baseline; where a prior section is ambiguous, Section 17 takes precedence. This document supersedes conflicting *draft domain-design assumptions* in the earlier V3 specification, but does not replace the current repository's engineering standards or implementation report. In particular, the earlier flat product schema and implicit key-availability model must be reconciled with the four-level model and explicit inventory statuses during final database design. Do not execute migrations or modify implementation merely because a proposal appears here.

### Revision history

| Revision | Date | Changes |
|---|---|---|
| 1.0 | 2026-12-04 | Catalog and Marketplace/Inventory design baseline, 14-table ERD and initial roadmap |
| 1.1 | 2026-12-04 | Identity proposal approved; two additional tables, authentication/session policy, cross-cutting validation/security requirements, updated 16-table ERD, tests and Cart next step |
| 1.2 | 2026-12-04 | All 20 Cart Domain decisions approved; two additional tables, guest/account storage, merge, quantities, pricing, idempotency requirements, updated 18-table ERD and checkout next step |
| 1.3 | 2026-12-04 | All 22 Orders & Checkout decisions approved; four purchase tables and shared idempotency table, signed quotes, atomic allocation, replay and historical access, updated 23-table ERD and Homepage next step |
| 1.4 | 2026-12-04 | All 14 Homepage decisions accepted as an adjustable implementation baseline; four dynamic sections, two configuration/content tables, independent providers, updated 25-table ERD and final database review next |
| 1.5 | 2026-12-04 | Final cross-domain review, physical implementation defaults, 25-table dependency order, strengthened key/offer integrity, technical closure and Task 003 handoff |

## 2. Completed foundation and engineering baseline

| Area | Status |
|---|---|
| Assignment analysis and scope | Complete |
| Visual research and design tokens | Baseline complete; remaining visual gaps documented separately |
| Task 001: Project Foundation | Reported complete |
| Task 002: Domain and Database Design | Conceptual design complete; final-review implementation defaults recorded in Section 17; physical schema verification pending |

Task 001 initially verified the Vite proxy through `GET /api/v1/health` and `/healthz`. A follow-up removed those application routes and their frontend UI. The independent React and Go shell applications and Compose PostgreSQL startup check remain. See the [implementation report](IMPLEMENTATION_REPORT.md) for the historical checks and later verification.

Continue following the existing `AGENTS.md` and `ENGINEERING_STANDARDS.md`:

- One Git repository; independent `frontend/` and `backend/` projects.
- Frontend: React, TypeScript, Vite, FSD, CSS Modules, existing design tokens, TanStack Query, centralized API client, English i18n, Oxlint and Oxfmt.
- Backend: Go, standard `net/http`, modular monolith, PostgreSQL, explicit dependencies, services, DTOs and mappers as appropriate. pgx/sqlc remain the planned persistence tooling.
- Relative imports inside a frontend module; `@/` aliases across module boundaries, respecting FSD public APIs.
- Keep component props and named types in separate files. Centralize configuration, constants, routes, endpoints, error codes and localized UI text at the appropriate scope.
- Maximum 150 physical lines for handwritten components, services, handlers and abstractions; justified exceptions for utilities, tests/fixtures, migrations and generated code as previously specified.
- Avoid unnecessary memoization, duplicate server requests, speculative abstractions and unused dependencies. Keep GitHub workflows out of the current scope.
- Treat all external input as untrusted; apply the agreed validation, normalization, authorization and security requirements in Section 8 across all modules.
- Maintain `docs/IMPLEMENTATION_REPORT.md` and full AI history under `docs/ai-logs/` for every implementation task; the original planning chat may be submitted as a share link. Preserve source transcripts and disclose omissions rather than inventing history.

## 3. Agreed marketplace scope

The application implements the buyer-facing experience only. Sellers exist as commercial records, not as authenticated users. No seller portal, admin panel, seller registration, role hierarchy, permissions, seller-management API, offer-management API or inventory-management API is planned. No real payment, payouts, commissions, disputes or refunds are required for this MVP.

A buyer can browse/search/filter products, compare sellers' offers, manage a cart, register/sign in, complete simulated checkout and access their own order history and purchased keys. Catalog data, sellers, offers and inventory are artificial demonstration data maintained outside the buyer application. Prefer repeatable, versioned seeds so reviewers can reproduce the dataset; the exact seed mechanism is pending.

## 4. Core domain model (agreed)

```mermaid
erDiagram
    CATALOG_ITEMS ||--o{ PRODUCTS : contains
    PRODUCTS ||--o{ OFFERS : has
    SELLERS ||--o{ OFFERS : provides
    OFFERS ||--o{ DIGITAL_KEYS : contains
```

| Level | Entity | Responsibility |
|---|---|---|
| 1 | CatalogItem | Shared descriptive identity of a game, gift card, subscription or other supported digital product |
| 2 | Product | A specific sellable variant: activation platform, region and type-specific attributes |
| 3 | Offer | Commercial conditions for a particular product from a particular seller |
| 4 | DigitalKey | An individual inventory unit delivered after successful purchase |

Agreed commercial rules:

1. Product does not own its current sale price or stock quantity.
2. Offer owns the sale price; available inventory determines stock.
3. The displayed lowest product price is derived from active, purchasable offers with available keys.
4. The cart references the selected offer, not just the product.
5. Fulfillment allocates a key from the chosen offer's inventory.
6. A buyer may remove a cart item, but cannot modify or delete catalog products, sellers, offers or inventory.
7. Purchased keys and historical purchase information remain accessible to the authorized buyer even if commercial records are later deactivated.

Example (illustrative): Cyberpunk 2077 is a catalog item; its Steam/Global/Standard variant is a product; Seller A's EUR 19.99 listing is an offer; a synthetic activation code assigned to that offer is a digital key.

## 5. Catalog Domain — 11 agreed tables

**Status:** the conceptual model, table count and specialization approach are agreed for the first stage. Exact columns, types, enum implementation, keys, constraints and indexes below remain a working proposal until the final schema review.

### 5.1 Design decisions

- Use dedicated relational tables for type-specific attributes. Do not use a wide product table, JSON/JSONB business-attribute bags or an EAV model.
- Keep developer and publisher as descriptive text in `game_details`; no separate developer/publisher tables or associated filters.
- Model platforms, regions and genres as reference data; a catalog item may have multiple genres.
- No separate category hierarchy for the initial scope. Navigation can use product type and existing classifications.
- Generate original illustrative product artwork rather than copying Eneba's images. Store image references at catalog-item level; no `products.cover_image_url` or variant-specific image system.
- Store image paths/URLs, not binary images in PostgreSQL. Decide the exact asset location and serving path during implementation; no media upload service is required.

### 5.2 Working table definitions

Proposed UUID identifiers, `timestamptz` audit fields and `snake_case` names are listed for review. All required columns are NOT NULL unless marked optional. `PK` = primary key, `FK` = foreign key, `UQ` = unique.

| Table | Proposed fields and constraints |
|---|---|
| `catalog_items` | `id` UUID PK; `product_type`; `name`; `slug` UQ; `description`; `status`; `created_at`; `updated_at` |
| `products` | `id` UUID PK; `catalog_item_id` FK; `platform_id` FK; `region_id` FK; `name`; `slug` UQ; `sku` UQ; optional `reference_price_minor` and `reference_currency` (paired); `status`; `created_at`; `updated_at` |
| `game_details` | `catalog_item_id` PK/FK; `developer`; `publisher`; optional `release_date` DATE |
| `game_variants` | `product_id` PK/FK; `edition` text |
| `gift_card_details` | `product_id` PK/FK; `face_value_minor` BIGINT > 0; `currency_code` |
| `subscription_details` | `product_id` PK/FK; `duration_value` integer > 0; `duration_unit` |
| `platforms` | `id` UUID PK; `code` UQ; `name`; optional `icon_url`; `is_active` |
| `regions` | `id` UUID PK; `code` UQ; `name`; `is_active` |
| `genres` | `id` UUID PK; `code` UQ; `name` |
| `catalog_item_genres` | `catalog_item_id` FK; `genre_id` FK; composite PK (`catalog_item_id`, `genre_id`) |
| `catalog_item_images` | `id` UUID PK; `catalog_item_id` FK; image path/URL; `image_type`; optional `alt_text`; `sort_order` integer >= 0 |

Working enum values:

| Type | Values |
|---|---|
| ProductType | `GAME`, `DLC`, `GIFT_CARD`, `SUBSCRIPTION`, `SOFTWARE` |
| CatalogItemStatus / ProductStatus | `DRAFT`, `PUBLISHED`, `ARCHIVED` |
| SubscriptionDurationUnit | `DAY`, `MONTH`, `YEAR` |
| CatalogImageType | `COVER`, `BANNER`, `SCREENSHOT` (screenshots optional in MVP) |

Every supported product type in this MVP is fulfilled through a synthetic digital key. Direct top-ups and service fulfillment are out of scope. The final schema must define which details rows are required or forbidden for each type (including DLC and SOFTWARE), how to enforce subtype consistency, and how to prevent duplicate semantic variants. A simple FK alone does not enforce type compatibility or mandatory subtype rows.

### 5.3 Catalog queries

| Filter / read concern | Data source |
|---|---|
| Product type | `catalog_items.product_type` |
| Name search | `catalog_items.name`, `products.name` |
| Platform | `products` → `platforms` |
| Region | `products` → `regions` |
| Genre | `catalog_item_genres` → `genres` |
| Sale price and availability | `offers` + `sellers` + `digital_keys` and publication status |
| Optional displayed discount | Comparable reference price and current available sale price |
| Images | `catalog_item_images` |

Use deterministic pagination and sorting, AND across filter dimensions and OR within a multi-select dimension (working proposal). Prevent duplicate product rows when joining genres and offers. Use an aggregate/read query for price and stock instead of N+1 queries. Proposed search uses PostgreSQL `pg_trgm`, case-insensitive exact/prefix/substring ranking before fuzzy matches; benchmark with seed data. No separate search service.

## 6. Marketplace & Inventory Domain — 3 working tables

**Status:** the four-level model, price/availability ownership, buyer-only behavior, historical access and deactivation/restrict-delete policy are agreed. The following field-level design is carried forward as the final-review baseline in Section 17; actual DDL and index performance remain unverified.

| Table | Proposed fields and constraints |
|---|---|
| `sellers` | `id` UUID PK; `name`; optional `description`, `logo_url`; `positive_feedback_count`, `total_feedback_count` integers; `status`; `created_at`; `updated_at` |
| `offers` | `id` UUID PK; `product_id` FK; `seller_id` FK; `price_minor` BIGINT > 0; `currency_code`; `status`; `created_at`; `updated_at`; proposed UQ (`product_id`, `seller_id`) |
| `digital_keys` | `id` UUID PK; `offer_id` FK; `key_value` TEXT UQ; `status`; `created_at`; `updated_at`; optional `sold_at`; purchased-order association via `order_item_keys` (Sections 10 and 17) |

| Type | Proposed values |
|---|---|
| SellerStatus | `ACTIVE`, `INACTIVE` |
| OfferStatus | `ACTIVE`, `INACTIVE` |
| DigitalKeyStatus | `AVAILABLE`, `SOLD`, `INVALID` |

Seller feedback: seed illustrative positive/total counts; derive the percentage as positive / total × 100 and show an explicit no-feedback state for zero total. Require `0 <= positive_feedback_count <= total_feedback_count`. No reviews subsystem is planned. One offer per product/seller is the proposed uniqueness rule.

Money: integer minor units (`BIGINT`/Go `int64`) for monetary computations; EUR-only settlement for MVP is the current proposal. Preserve currency code, enforce allowed currency and safe API numeric bounds; gift-card face value is independent and can use a different currency. Never compare reference and offer prices in different currencies. Do not introduce foreign-exchange logic.

Inventory: no separate `inventory` table or stored quantity counters. Count eligible `AVAILABLE` keys by offer. An active offer with no available keys is sold out, not a separate stored `OfferStatus`. Proposed `SOLD` and `INVALID` are terminal for this demo; `sold_at` is present exactly for sold keys. `SOLD` does not mean redeemed or activated. Use globally unique synthetic keys only; do not seed real activation codes. Restrict key-value responses to authorized purchasing/order flows; do not include key values in public listings or logs.

### 6.1 Purchase eligibility and read models

An offer is purchasable only when the catalog item and product are published, seller and offer are active, and enough keys are available for the requested quantity. For listing a product as available, at least one key is required. Finalize how inactive platform/region reference records affect public visibility before migration.

Return derived values such as `lowestPrice`, `availableOffersCount` and `isAvailable` in read DTOs. Do not persist these values in `products` at this stage. For an unavailable product, price should be null rather than zero. Proposed price filter applies to the lowest currently available offer price, with deterministic tie-breaking for equal prices. Recheck all purchase conditions at checkout.

### 6.2 Deletion and history policy (agreed)

| Record / action | Policy |
|---|---|
| Seller / Offer | Deactivate through controlled manual data maintenance; no public management API |
| Unpurchased digital key | Invalidate rather than remove through buyer UI |
| Sold digital key | Retain and protect; do not re-sell |
| Historical purchase | Preserve original commercial facts and access to assigned key |
| Cart item | Buyer may delete their own item; inventory and offer remain unchanged |

Use `ON DELETE RESTRICT` for commercial and historical relationships where deletion would destroy purchase information. Do not add a generic `deleted_at` mechanism at this stage. Session/cart cleanup and dependent non-commercial rows require their own FK policies. Keep unavailable cart items visible with an explanation rather than silently deleting them (working UX proposal). Deactivation after purchase does not revoke access to an already purchased key.

### 6.3 Transaction design (working proposal)

With simulated synchronous payment, no inventory reservation is necessary. A cart does not lock or reserve keys. The checkout transaction must validate price and availability, lock relevant rows in a consistent order, allocate keys, create the historical order records, mark allocated keys sold, clear the purchased cart and commit. Roll back all changes on failure. Never reveal keys before commit.

The agreed Orders/Checkout design in Section 10 defines idempotency, order-to-key cardinality, ownership, snapshots and locking across publication/seller/offer/inventory changes. All concurrent writers, including any manual maintenance performed against a live demo, must follow the agreed concurrency protocol. A status column alone is not protection against double allocation; use row locking and a unique order-to-key association with offer consistency enforced. Test simultaneous purchase of the last available key.

### 6.4 Candidate indexes (not final DDL)

- Unique offer `(product_id, seller_id)` if the proposed uniqueness rule is adopted; `(product_id, price_minor)` and `(seller_id)` for lookup/filtering.
- `digital_keys(offer_id)` plus a candidate partial index `(offer_id, id) WHERE status = 'AVAILABLE'` for allocation and stock queries.
- Reference FKs, reverse genre lookup and normalized title trigram indexes as required by actual queries.
- Review index redundancy and verify plans with `EXPLAIN ANALYZE` against seeded data. Do not create indexes simply because a field exists.

## 7. Identity & Authentication Domain — 2 agreed tables

**Status:** the project owner explicitly approved the Identity & Authentication proposal, including its 15 decisions, on 2026-12-04. Implementation has not started. Final physical DDL and API details remain subject to the cross-domain review.

### 7.1 Scope and entities

Only buyers have authenticated accounts. Guests can browse the catalog and maintain a guest cart; checkout, account cart and order/key history require authentication. No RBAC, seller accounts, OAuth, MFA, email verification, password recovery or full profile management in this MVP. Document the lack of verified email and password recovery as limitations; do not imply that registration proves email ownership.

| Table | Field | Type / constraints |
|---|---|---|
| `users` | `id` | UUID PK |
| `users` | `email` | VARCHAR(254), unique, required, case-insensitive identity |
| `users` | `password_hash` | TEXT, required; encoded Argon2id hash |
| `users` | `display_name` | VARCHAR(100), required |
| `users` | `status` | UserStatus, required |
| `users` | `created_at`, `updated_at` | TIMESTAMPTZ, required |
| `sessions` | `id` | UUID PK |
| `sessions` | `user_id` | UUID FK to users, required |
| `sessions` | `token_hash` | BYTEA, unique, required; SHA-256 digest (32 bytes) |
| `sessions` | `csrf_token_hash` | BYTEA, required; session-bound token digest |
| `sessions` | `created_at`, `expires_at` | TIMESTAMPTZ, required |
| `sessions` | `revoked_at` | TIMESTAMPTZ, nullable |

`UserStatus`: `ACTIVE`, `INACTIVE`. An inactive user cannot log in or use an existing session. No separate session status column: revoked and expired states are derived from timestamps; a session is valid only if not revoked, not expired and owned by an active user. Define FK deletion policy, timestamp checks, digest-length constraints and cleanup indexes at final DDL review. Revoked/expired sessions can be physically cleaned up; no indefinite retention is required. User deactivation does not delete purchase history.

Normalize email by trimming surrounding whitespace and lowercasing under the application's case-insensitive identity policy. Enforce canonical uniqueness in PostgreSQL (including concurrent registration); do not remove dots or plus-address suffixes. Final email canonicalization and database constraint mechanism must agree. Do not collect addresses, phone numbers, date of birth, balance or unrelated profile data.

### 7.2 Credentials and server-side sessions

- Use Argon2id for passwords via a maintained Go implementation, with a random salt and encoded algorithm/parameters/salt/hash in one stored value. Baseline parameters discussed: 19 MiB memory, two iterations and parallelism 1; benchmark and configure before deployment.
- Password policy: 15–128 characters, Unicode and spaces allowed, no mandatory character classes. Do not trim, normalize, silently truncate or generically sanitize passwords. Enforce bounded input size before hashing.
- Generate opaque 32-byte random session tokens using `crypto/rand`, encode with URL-safe Base64, and store only their SHA-256 digest. No JWT, refresh tokens or browser-accessible session credentials.
- Absolute session lifetime: seven days; no sliding expiration or idle timeout in the current scope. Multiple devices have independent sessions. Logout revokes only the current session and clears its cookie. New login creates a fresh session and revokes an existing session for the current browser where present; other devices remain signed in.
- Registration creates the user and first session atomically, then signs the buyer in. Only issue credentials after successful commit. Reject duplicate email via the database uniqueness constraint and safely map the error.
- Login checks credentials and active account status; unknown users and wrong passwords return the same generic failure. Use a dummy password-hash verification for unknown users to reduce timing differences. Rate-limit registration/login by IP and account identifier with bounded resource use. Limit concurrent expensive password hashing; exact thresholds remain implementation configuration.
- No account existence disclosure in login error messages. Registration without email verification may still reveal whether an account exists; document that limitation rather than claim complete enumeration resistance.

Production cookie: `__Host-session`, `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`, no `Domain`, `Max-Age=604800` aligned with server expiration. Use a separate development-only cookie configuration for local HTTP; never weaken production HTTPS/security settings. Do not store session tokens in localStorage or sessionStorage.

### 7.3 CSRF and authorization

Validate the configured trusted `Origin` for state-changing requests, including register/login. Reject untrusted or missing origins under the browser API policy; do not use unrestricted CORS or wildcard credentialed origins. Use a session-bound CSRF token for authenticated mutations, delivered separately from the HttpOnly session cookie and sent in `X-CSRF-Token`. Compare token digests securely. SameSite is defense in depth, not the sole CSRF protection.

**Final-review API default:** derive a stable session-bound CSRF token from the authenticated cookie with a separate HMAC secret as described in Section 17.4. Do not recover plaintext from a hash or rotate across tabs on reload. Auth/CSRF responses must not be publicly cached or logged. Do not implement state-changing GET endpoints.

Authentication identifies the buyer; authorization checks resource ownership even without roles. Derive `user_id` from the validated session, never trust a client-supplied owner ID. Apply ownership checks to all account-cart, order and purchased-key reads/mutations, including direct resource-ID requests. Return a consistent safe error without leaking another buyer's records. Public catalog/offer endpoints never return key values or internal credentials.

### 7.4 API and frontend behavior

| Method | Endpoint | Access |
|---|---|---|
| POST | `/api/v1/auth/register` | Public, validated origin |
| POST | `/api/v1/auth/login` | Public, validated origin |
| POST | `/api/v1/auth/logout` | Authenticated, CSRF protected |
| GET | `/api/v1/auth/me` | Authenticated, no-store |

The CSRF recovery contract, DTOs and exact status/error mappings will be finalized in OpenAPI. Return only safe user DTOs. The frontend keeps current-user server state in the existing single TanStack Query client with one canonical `/auth/me` query key; no extra Zustand/AuthContext state store. Share it across header, guards, checkout and history. Distinguish loading, authenticated, unauthenticated and network/error states; a connection failure does not mean logout. On session/account changes invalidate or remove account-scoped cached data, including cart/orders/keys, to prevent cross-account leaks. Do not retry expected authentication failures as transient network failures.

Suggested FSD slices: `pages/login`, `pages/register`, `features/sign-in`, `features/sign-up`, `features/sign-out`, `entities/user`, `entities/session`. Backend auth module separates domain, application, infrastructure and transport responsibilities as appropriate. Repositories, password hashing, token generation and middleware are candidate boundaries, not instructions to create empty layers. Preserve existing line-limit, import, i18n and dependency rules.

Candidate centralized error codes: `VALIDATION_ERROR` (400), `INVALID_CREDENTIALS` (401), `AUTHENTICATION_REQUIRED` (401), `SESSION_EXPIRED` (401), `CSRF_VALIDATION_FAILED` (403), `RESOURCE_NOT_FOUND` (404), `REGISTRATION_FAILED` (409), `RATE_LIMIT_EXCEEDED` (429). Final contract and localization remain to be implemented; never expose raw infrastructure errors.

## 8. Cross-cutting Input Validation & Security (agreed)

**Status:** the project owner explicitly requested sanitization and rejection of unexpected input across the application. This is a mandatory engineering requirement for subsequent design and implementation tasks, not a feature limited to Identity. Incorporate into `AGENTS.md`, `ENGINEERING_STANDARDS.md` and the test strategy when updating repository documentation.

### 8.1 Trust boundary and input pipeline

Treat all HTTP inputs, URL parameters, query strings, headers, cookies, request bodies and browser-stored cart data as untrusted. Enforce request size/content type, strict decoding, field validation and field-specific normalization, authentication/authorization, business invariants, parameterized persistence and database constraints. Order cheap checks and authorization before expensive operations where possible. Frontend validation improves UX but is never the security boundary.

Distinguish validation (accept/reject), normalization (canonical representation), sanitization (field-specific removal/transformation only when appropriate), contextual output escaping, parameterized SQL and ownership/business checks. Do not create a blanket sanitizer that changes passwords, digital keys or arbitrary data. Do not silently coerce invalid input into valid-looking values.

| Input | Required handling |
|---|---|
| Email | Trim, lowercase under identity policy, validate syntax and length |
| Password / activation key | Preserve contents; enforce intended format/size without generic transformation |
| Display name | Trim, enforce length and appropriate character policy; allow normal Unicode names |
| UUID / token / cookie | Strict format, encoding and length checks |
| Search | Normalize whitespace as appropriate, limit length; escape LIKE wildcard characters when literal matching is intended |
| Quantity | Positive integer within configured maximum; validate available stock on server |
| Price filters | Nonnegative integer minor units, valid range and safe numeric bounds |
| Pagination | Positive bounded page size and valid offset/cursor |
| Sorting / enum | Allowlisted values; never interpolate arbitrary user input as SQL identifiers |
| Redirects | Allowlisted safe internal routes; reject external or protocol-relative destinations |
| JSON | Strict request-specific DTOs; reject unknown, duplicate or ambiguous fields and wrong types |
| Headers | Validate expected format and limits; trust proxy metadata only from configured proxies |

For Go HTTP JSON decoding, use `DisallowUnknownFields()` where applicable, plus explicit checks for body size, exactly one JSON object, required fields, invalid types, trailing data and duplicate/ambiguous keys (including case aliases if applicable). The standard decoder option alone does not enforce all of these. Keep server-owned fields such as roles, status, prices, ownership and balances out of buyer mutation DTOs. Validate query parameters as well; explicitly define which may repeat. Centralize reusable mechanisms without moving domain-specific rules out of their owning modules.

### 8.2 Security controls and tests

| Risk | Required mitigation |
|---|---|
| SQL injection | Parameterized pgx/sqlc queries, allowlisted dynamic sort choices |
| XSS | React escaping, safe URL/rendering contexts, avoid unsafe HTML, appropriate CSP |
| CSRF | Trusted Origin checks, session-bound CSRF token, SameSite cookies |
| Mass assignment | Strict request DTOs with explicit writable fields |
| IDOR | Server-side resource ownership checks |
| Brute force / resource exhaustion | Argon2id, rate limiting, body/field/page limits, timeouts, bounded costly work |
| Session fixation / hijacking | Fresh tokens at login, secure HttpOnly cookies, HTTPS, expiry and revocation |
| Information disclosure | Safe errors, response DTOs, secret/key redaction, no sensitive response caching |
| Price manipulation | Server-calculated prices and totals; revalidate before checkout |
| Double sale / duplicate checkout | Atomic transactions, locks, integrity constraints and idempotency |
| Open redirect | Internal redirect allowlist |

Keep validation constants at their appropriate ownership level, localized messages in i18n and canonical error codes in the shared API contract. Candidate reusable backend locations: `internal/platform/validation`, `normalization`, HTTP decoding/middleware and security helpers, respecting existing package naming; frontend shared validation/normalization helpers only when needed. These are responsibilities, not mandatory speculative directories.

Test malformed/oversized JSON, unexpected fields (e.g. `role`, `status`, `balance`), duplicate keys, invalid types/enums/UUIDs, unsafe redirects, pagination/quantity bounds, injection-like input, unauthorized ownership, invalid origin/CSRF, and credential/token leakage. Verify valid inputs remain unchanged where required (especially passwords). Use AAA test structure, and verify database constraints as the final integrity boundary.

## 9. Cart Domain — 2 agreed tables

**Status:** the project owner approved all 20 Cart Domain decisions. This is the agreed design baseline, not implemented functionality. Physical DDL and exact DTOs remain for final review; the shared idempotency design is now agreed in Section 10.

### 9.1 Scope and invariants

- Guests can browse and manage a cart; authentication is required for checkout and the persistent account cart. One account has at most one cart, created lazily on the first add or merge. Clear items after a successful purchase but retain the cart row.
- A cart item identifies an `Offer`, not a `Product`. Different sellers' offers for the same product are distinct items; adding the same offer increases the existing quantity. Never silently substitute a different seller.
- Adding, updating, removing, clearing or merging cart items does not reserve, allocate, invalidate or otherwise mutate digital keys. Multiple buyers may independently request the same available inventory; allocation occurs only in checkout.
- No separate cart statuses, archived carts, saved-for-later, promotions, coupons, service fees, commissions or additional tax calculation in the simulated MVP. The total equals the sum of purchased lines.

### 9.2 Guest and account storage

Guest state is stored in localStorage as a versioned structure containing only offer IDs and quantities, e.g. `{ "version": 1, "items": [{ "offerId": "<uuid>", "quantity": 2 }] }`. The local storage schema version is distinct from the server cart version. Validate structure and limits on read; handle malformed data and storage failures safely. Never store session tokens, keys, user details, product descriptions, seller details, prices or stock there. Obtain display details and live availability via a single batched preview request. A guest has no persistent historical price comparison after reload.

Authenticated cart state lives in PostgreSQL. All account cart operations derive the owner from the validated session, never from a client-supplied user ID.

| Table | Field | Type / constraints |
|---|---|---|
| `carts` | `id` | UUID PK |
| `carts` | `user_id` | UUID FK to users, UNIQUE, NOT NULL |
| `carts` | `version` | BIGINT NOT NULL DEFAULT 0, CHECK >= 0 |
| `carts` | `created_at`, `updated_at` | TIMESTAMPTZ NOT NULL |
| `cart_items` | `id` | UUID PK |
| `cart_items` | `cart_id` | UUID FK to carts, NOT NULL |
| `cart_items` | `offer_id` | UUID FK to offers, NOT NULL |
| `cart_items` | `quantity` | INTEGER NOT NULL, CHECK > 0 |
| `cart_items` | `price_at_add_minor` | BIGINT NOT NULL, CHECK > 0; server-derived informational snapshot in EUR |
| `cart_items` | `created_at`, `updated_at` | TIMESTAMPTZ NOT NULL |

Additional constraint: `UNIQUE (cart_id, offer_id)`. Candidate indexes: unique `(user_id)` on carts, unique `(cart_id, offer_id)` on cart_items, and `(offer_id)` on cart_items for reverse lookup/FK maintenance. No redundant standalone cart_id index. Unique constraints supply their own indexes. Proposed deletion actions: `users → carts` CASCADE, `carts → cart_items` CASCADE, `offers → cart_items` RESTRICT. Account deletion is not exposed by the buyer API; historical order retention is reviewed separately.

### 9.3 Quantity and availability

| Limit | Agreed value |
|---|---:|
| Minimum quantity per offer | 1 |
| Maximum quantity per offer | 10 |
| Maximum distinct offers per cart | 50 |
| Maximum total quantity per cart | 100 |

Keep limits in business configuration and enforce them server-side inside the cart mutation transaction; client limits are UX only. Validate stock and the shared purchase-eligibility rules when adding or increasing quantities. The database enforces positive quantities and uniqueness; cross-row limits are checked in the application under the cart lock.

Do not silently remove or reduce existing positions when price, stock or seller availability changes. Display the reason and allow the buyer to remove the item or correct its quantity. Checkout is all-or-nothing for the current cart: block it until every line is purchasable. No automatic partial checkout.

Computed read-model availability values: `AVAILABLE`, `OUT_OF_STOCK`, `INSUFFICIENT_STOCK`, `OFFER_UNAVAILABLE`, `SELLER_UNAVAILABLE`, `PRODUCT_UNAVAILABLE`. They are not persisted statuses. Apply the same eligibility rules as the catalog and checkout, including CatalogItem and Product publication, seller/offer activity and adequate available keys. Final precedence for multiple simultaneous reasons and handling of missing guest offer IDs will be defined in the API contract.

### 9.4 Pricing and cart version

`price_at_add_minor` records the server-observed unit price when a new account-cart line is created; it is not a guaranteed sale price. Preserve the initial snapshot when increasing an existing line. The cart read model returns the current price, selected quantity, available quantity and price-change information. Product/seller metadata comes from the relevant catalog and marketplace records. All monetary calculations use integer minor units with checked arithmetic; line total = current unit price × quantity, subtotal = sum of line totals. Define the display subtotal for unavailable lines explicitly in the API contract; never treat it as a purchasable quote. Do not persist derived totals, counts, stock or discounts on the cart.

`carts.version` increases on actual changes to cart contents, including clearing after checkout, and supports detection of stale checkout state across devices. Changes to offer prices, inventory or publication do not change the cart version; revalidate those separately during checkout. Use server-side pricing only. The client cannot provide a price, discount, owner, seller or key assignment.

### 9.5 Merge and idempotency

On successful authentication, merge guest contents into the account cart. Add quantities for matching offer IDs; add eligible new offers subject to stock and the configured per-offer, distinct-line and total limits. Preserve pre-existing account positions, even if currently unavailable or above current stock. Limit only the newly added quantity. Missing/inactive/unavailable guest offers are skipped with explicit reasons. Return the accepted and rejected quantities and reasons, plus authoritative cart state (or a contract-defined refresh). Example: account 4 + guest 3, stock 5 → account 5, 2 not added. Do not silently drop quantities without reporting the outcome.

Generate a unique `Idempotency-Key` for each merge intent and each additive POST operation. Persist the operation identity, request fingerprint and result atomically with the mutation, scoped to the authenticated user and operation. Same key and same request must not apply twice; same key and different request must be rejected. Reuse the same key and payload on retry after an ambiguous network failure; do not generate a fresh key for that retry. Use the shared `idempotency_records` table, operation scope, retention and concurrent replay rules in Section 10. Exact response encoding and safe client retry persistence remain for final review.

Only clear the processed guest snapshot after a confirmed successful merge response, including reported partial acceptance/rejection. Preserve it when the outcome is unknown or the backend is unreachable. Account switching, reload during merge and simultaneous guest changes across tabs require explicit lifecycle handling; do not merge one account's pending request into another account. Resolve the exact retry/merge state machine in the API/implementation review. Checkout must not proceed while merge state is unresolved.

### 9.6 API and transaction boundaries

| Method | Endpoint | Access / semantics |
|---|---|---|
| POST | `/api/v1/cart/preview` | Public, read-only batched preview of submitted items |
| GET | `/api/v1/cart` | Authenticated, authoritative cart state |
| POST | `/api/v1/cart/items` | Authenticated, additive quantity, idempotency protected |
| PATCH | `/api/v1/cart/items/{offerId}` | Authenticated, absolute positive quantity |
| DELETE | `/api/v1/cart/items/{offerId}` | Authenticated, remove one offer position |
| DELETE | `/api/v1/cart/items` | Authenticated, clear all positions |
| POST | `/api/v1/cart/merge` | Authenticated, idempotent additive guest merge |

All authenticated mutations require the agreed origin/CSRF protection. Use strict DTOs, bounded bodies and arrays, valid UUIDs, positive integral quantities, duplicate-offer rejection and validated idempotency keys; reject unknown fields and malformed localStorage-derived inputs. Preview is bounded and rate-limited as appropriate; it never creates a cart or mutates inventory. Quantity zero is not an update: use DELETE. Final error codes and DTOs belong in the shared contract.

For authenticated mutations: begin transaction; safely find/create the unique user cart under concurrent first requests; lock its row; validate ownership, input, stock and limits; mutate items; increment version if changed; record idempotency result where needed; commit. All mutations of the same cart serialize through this lock. GET may return an empty logical cart without creating a row. The cart lock does not reserve inventory. Checkout uses the compatible lock order and rechecks all purchase conditions as defined in Section 10. No unnecessary writes on reads.

### 9.7 Implementation architecture

Guest cart: a small `useSyncExternalStore`-based store backed by localStorage. Account cart: existing TanStack Query client, canonical account-scoped keys and targeted invalidation/update. A cart model/facade provides one UI-facing interface, hiding the storage distinction. Switch to server state after merge; clear private cached cart data on logout/account switch without copying it to guest storage. Handle auth loading/network error distinctly from confirmed guest state. No additional Redux/Zustand dependency.

Candidate FSD slices: `pages/cart`, `widgets/cart-item-list`, `widgets/cart-summary`, `features/add-to-cart`, `features/update-cart-quantity`, `features/remove-from-cart`, `features/clear-cart`, `entities/cart`. Backend `internal/modules/cart` owns domain, application, repository/infrastructure and HTTP transport responsibilities, with shared purchase eligibility exposed by the appropriate marketplace boundary. Use simple composition, narrow repository interfaces, transaction boundaries and merge strategy where useful; do not create speculative empty directories or duplicate availability logic. Maintain the existing 150-line limit, i18n, strict typing and test conventions.

## 10. Orders & Checkout Domain — 4 agreed domain tables + 1 technical table

**Status:** all 22 proposed decisions were accepted by the project owner. The design is agreed; implementation, exact DDL, API schemas and verification remain outstanding. The separate key-assignment table, payment entity and shared idempotency mechanism are part of the baseline. Do not treat successful design review as evidence that concurrency or security has been verified.

### 10.1 Scope and lifecycle

- Authenticated buyers purchase the entire valid cart in one order, potentially containing offers from multiple sellers. No seller-specific suborders, partial fulfillment, reservation, commissions, real payments, refunds, payouts or activation verification.
- Checkout is synchronous and all-or-nothing. Successful orders have status `COMPLETED`; successful payments have provider `SIMULATED` and status `SUCCEEDED`. No pending-order state machine is needed.
- Deterministically simulate both successful and declined payments through the demo UI, with no real card details, payment gateway or random failure. Decline creates no order or payment and leaves cart and inventory unchanged; a technical idempotency outcome may be recorded.
- Historical order facts remain unchanged after commercial data changes. Only the owner can retrieve the purchased keys; `SOLD` is terminal and does not mean redeemed.

### 10.2 Agreed logical tables and working physical definitions

Required fields are NOT NULL unless indicated otherwise. Exact types, checks and enum representation remain subject to the final physical-schema review.

| Table | Fields and constraints |
|---|---|
| `orders` | `id` UUID PK; `order_number` BIGINT generated UQ (gaps allowed); `user_id` FK; `total_minor` BIGINT > 0; `currency_code` CHAR(3); `status` COMPLETED; `created_at` TIMESTAMPTZ |
| `order_items` | `id` UUID PK; `order_id` FK; `offer_id` FK; `product_name` VARCHAR(255); `product_type`; `platform_name` VARCHAR(100); `region_name` VARCHAR(100); `seller_name` VARCHAR(150); `unit_price_minor` BIGINT > 0; `quantity` INTEGER > 0; `line_total_minor` BIGINT > 0; UQ (`order_id`, `offer_id`); line total equals unit price × quantity |
| `payments` | `id` UUID PK; `order_id` FK UQ; `amount_minor` BIGINT > 0; `currency_code` CHAR(3); `provider` SIMULATED; `status` SUCCEEDED; `created_at` TIMESTAMPTZ |
| `order_item_keys` | `order_item_id` FK; `digital_key_id` FK; `offer_id` UUID (final-review addition); composite PK (`order_item_id`, `digital_key_id`); UQ (`digital_key_id`); composite FKs enforce matching offer (Section 17.3) |
| `idempotency_records` (technical) | `id` UUID PK; `user_id` FK; `operation`; `idempotency_key` UUID; `request_hash` BYTEA; optional `response_status` INTEGER and `response_payload` BYTEA; `created_at`, `expires_at` TIMESTAMPTZ; UQ (`user_id`, `operation`, `idempotency_key`); expiry after creation |

Use explicit typed snapshot fields, not JSONB business attributes. `product_name` captures the meaningful purchased variant, including edition, face value or subscription duration as applicable. Preserve original seller/platform/region names and price. Keep the actual `key_value` only in `digital_keys`; the separate assignment table records which key belongs to which historical order line. One key can be assigned at most once. Each order line has exactly `quantity` assigned SOLD keys, all belonging to the selected offer. Each completed order has exactly one successful payment. Sum of line totals equals order total; payment amount and currency equal order amount and currency. All settlement remains EUR under the current money model. Use integer arithmetic with explicit safe bounds for database, Go and JavaScript representations.

Unique constraints do not alone guarantee all cross-table invariants. Enforce these in the shared transaction, and settle any additional composite FKs or deferred integrity checks in final review. Never expose a partially written order. Historical records have no buyer-facing mutation or deletion API.

### 10.3 Signed checkout quote

- `POST /api/v1/checkout/quote` validates the current nonempty cart and calculates the authoritative commercial conditions. Produce a stateless quote signed with HMAC-SHA256 using a separate server secret from environment configuration; no quote table. Secret must remain stable across relevant restarts; never commit or log it.
- Quote contents: unique quote ID, buyer ID, cart ID/version, canonical offer IDs/quantities/unit prices, total minor units, currency, issued-at and expiry. Lifetime: 5 minutes. Client receives the display summary and an opaque signed `quoteToken`; signing gives integrity, not confidentiality.
- A quote is not a reservation or guarantee of availability or price. On new confirmation, verify signature, expiry, ownership, cart identity/version and actual contents; recompute eligibility, prices and stock under transaction locks. Both increases and decreases in price require renewed confirmation. Cart changes invalidate the quote. Compare each line, not merely the aggregate total.
- Strictly bound and validate token length, format and contents; reject unexpected request fields. Finalize canonical encoding, version/purpose separation, secret handling and error mapping before implementation.

### 10.4 Transaction and locking protocol

Use `READ COMMITTED` and explicit PostgreSQL row locks. Do not use `SKIP LOCKED` for MVP allocation; wait within bounded timeouts to avoid falsely reporting unavailable inventory. All repositories participating in checkout share the same transaction. Authenticate, verify origin/CSRF, validate the request envelope, then:

1. Begin transaction; claim or replay the account-scoped idempotency record. A committed replay returns the prior result without revalidating expired quote or changed cart.
2. For a new purchase, verify the quote; lock the relevant account/cart and verify cart version and items.
3. Lock and recheck catalog items, products, sellers, offers and keys, acquiring locks in a stable order across groups and by ID within groups. Use shared locks where sufficient to prevent changes to checked facts and exclusive locks for mutations.
4. Recompute current prices, availability and required quantities. Select sufficient AVAILABLE keys using a deterministic ordering and `FOR UPDATE`; fail if the required count is not available.
5. Simulate payment; on success create the order and typed snapshot lines, mark selected keys SOLD with `sold_at`, insert key assignments and the successful payment record.
6. Clear cart items, increment cart version, persist idempotency result atomically, commit. Return success only after commit; retrieve keys separately.

Global lock order (refined in Section 17): idempotency record → user → cart → catalog items → platforms → regions → products → sellers → offers → digital keys. All concurrent writers, including controlled manual maintenance, must respect the applicable protocol. Recheck all status and pricing predicates while locks are held. Bound transaction/lock wait times and retry deadlocks only by retrying the whole transaction with the same idempotency identity. Technical errors roll back the entire operation. For deterministic decline, record the terminal technical outcome without mutating commercial records. Do not introduce external payment calls into this database transaction.

Candidate allocation query (not final sqlc query):

```sql
SELECT id FROM digital_keys
WHERE offer_id = $1 AND status = 'AVAILABLE'
ORDER BY id LIMIT $2 FOR UPDATE;
```

### 10.5 Shared durable idempotency

Operations: `CART_ADD`, `CART_MERGE`, `CHECKOUT`. Uniqueness scope is authenticated user + operation + UUID idempotency key. Hash the validated canonical DTO, so JSON field order is not a semantic change. Claim the record and persist the outcome in the same transaction as the mutation; concurrent duplicates wait for the first transaction and replay its committed result. No second cart increment, merge or order allocation.

| Situation | Required behavior |
|---|---|
| New key | Execute once |
| Same key and same request | Return original recorded result |
| Same key and different request | `409 IDEMPOTENCY_CONFLICT` |
| First transaction rolled back | Permit retry with the same identity |
| Commit succeeded but response lost | Replay original result, even if quote has expired or cart was cleared |
| Payment declined | No business mutation; replay recorded decline for same intent; a new deliberate payment attempt uses a new key |

Authenticate and authorize before replay. Do not bypass CSRF. Store only bounded, non-secret technical outcomes; no credentials, cookies, session tokens or digital key values. The proposed BYTEA response format is not a product attribute store; settle whether typed references or a bounded serialized response best satisfy replay semantics in final review. Replay of a historical cart response must not overwrite newer authoritative cart state: refresh it as necessary.

Proposed retention accepted as design baseline: 24 hours for cart operations, 7 days for checkout. Cleanup removes only technical records. Document the finite retry window; do not silently retry with a new key after an ambiguous outcome or across account changes. Old quote/cart versions prevent a completed checkout from being executed again after normal record expiry. Define safe account-scoped client retry persistence and cleanup/expiry race handling before coding. Reconcile outcomes after network loss, reload and account switch; do not store key values or credentials in browser persistence.

### 10.6 API and frontend behavior

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/v1/checkout/quote` | Validate cart and issue signed quote |
| POST | `/api/v1/checkout/confirm` | Confirm a specific quote with simulated payment |
| GET | `/api/v1/orders` | Owner-scoped, paginated history |
| GET | `/api/v1/orders/{orderId}` | Historical order details without key values |
| GET | `/api/v1/orders/{orderId}/keys` | Owner-only assigned key retrieval |

All endpoints require authentication. POST requests require agreed origin/CSRF protection; confirmation also requires UUID `Idempotency-Key`. Confirm DTO: `{ "quoteToken": "...", "paymentSimulation": "SUCCESS" }` (or agreed decline value; finalize exact enum in contract). No client-supplied owner, quantities, prices or totals. Successful response contains order ID, order number, COMPLETED status and authoritative Money total; no key values.

Stable error-code candidates: `CART_EMPTY`, `CART_CHANGED`, `PRICE_CHANGED`, `INSUFFICIENT_STOCK`, `OFFER_UNAVAILABLE`, `CHECKOUT_QUOTE_EXPIRED`, `IDEMPOTENCY_CONFLICT` (409); `INVALID_CHECKOUT_QUOTE` (400); `PAYMENT_DECLINED` (422); `RESOURCE_NOT_FOUND` (404); `AUTHENTICATION_REQUIRED` (401); `CSRF_VALIDATION_FAILED` (403); `CHECKOUT_TEMPORARILY_UNAVAILABLE` (503). Finalize shared contract and i18n; no raw internal errors.

Order history must show original product variant, seller, quantity, unit/line/total price, purchase date and status even when a seller or offer is inactive. Return 404 for foreign or missing orders. Reveal keys only via the owner-checked endpoint, with `Cache-Control: no-store`; no key values in general order lists, logs, persistent browser stores, idempotency responses or analytics. Keep revealed values only temporarily in memory, clear on closing the view or account change/logout; UI masking alone is not security. Provide copy-to-clipboard with user action.

Frontend uses TanStack Query for history/details and mutations; temporary checkout quote and simulation choice stay local. Keep confirmation disabled while pending, but rely on backend idempotency. On unknown outcome, retry the same key and payload. Target invalidation to cart, history and affected catalog/offer availability queries. Candidate FSD slices: `pages/checkout`, `checkout-success`, `orders`, `order-details`; `widgets/checkout-summary`, `order-list`; `features/confirm-checkout`, `simulate-payment`, `reveal-digital-key`, `copy-digital-key`; `entities/order`, `checkout`. Do not create empty speculative slices.

Backend modular boundaries: checkout orchestration, order read/ownership logic, simulated payment strategy and shared `platform/idempotency`. Use narrow repositories, a transaction abstraction (Unit of Work), Money value object, typed DTOs/mappers and dependency injection where useful. No CQRS framework, Saga, event sourcing or messaging infrastructure. Preserve existing engineering constraints.

### 10.7 Constraints, indexes and deletion

Use NOT NULL, positive quantity/amount checks, supported currency/status constraints, unique order number, unique order/offer line, unique payment/order, unique assigned key, unique idempotency scope and valid expiration. Validate cross-row counts, sums and offer consistency as described above. Candidate indexes:

| Table | Index |
|---|---|
| `orders` | `(user_id, created_at DESC, id DESC)` for history and stable pagination; unique order number |
| `order_items` | UNIQUE `(order_id, offer_id)`; `(offer_id)` reverse FK lookup |
| `payments` | UNIQUE `(order_id)` |
| `order_item_keys` | PK `(order_item_id, digital_key_id)`; UNIQUE `(digital_key_id)` |
| `idempotency_records` | UNIQUE `(user_id, operation, idempotency_key)`; `(expires_at)` for cleanup |

Do not duplicate automatic PK/UNIQUE indexes. Validate candidates with actual queries and `EXPLAIN ANALYZE`.

FK deletion policy: RESTRICT for users → orders, orders → order_items/payments, offers → order_items, order_items → order_item_keys, digital_keys → order_item_keys. CASCADE for users → idempotency_records (account deletion itself is out of buyer API scope and restricted by existing orders). `ON DELETE RESTRICT` does not prevent arbitrary updates or direct deletion of leaf records; enforce immutability through permitted application operations and appropriate database privileges. Keep commercial history intact.

### 10.8 Acceptance invariants and verification gates

| ID | Invariant |
|---|---|
| CHK-001 | Only authenticated buyers may purchase |
| CHK-002 | Server determines price |
| CHK-003 | Price changes require renewed confirmation |
| CHK-004 | Cart changes invalidate quote |
| CHK-005 | Quote does not reserve keys |
| CHK-006 | All-or-nothing checkout |
| CHK-007 | Key sold at most once |
| CHK-008 | Assigned key count equals purchased quantity |
| CHK-009 | Keys belong to selected offer |
| CHK-010 | Order total equals sum of lines |
| CHK-011 | Payment amount/currency equals order |
| CHK-012 | Identical replay creates no second order |
| CHK-013 | Decline preserves cart and inventory |
| CHK-014 | Historical snapshots remain independent of current prices |
| CHK-015 | Only order owner retrieves keys |
| CHK-016 | SOLD keys never return to availability |

Verification must cover unit tests (Money, quotes, eligibility), real PostgreSQL integration tests (constraints, concurrent transactions, rollback, idempotency), HTTP authorization/validation tests and E2E buyer flow. Mock repositories cannot establish row-lock correctness. No such tests have been run as part of this design revision. See the expanded scenario matrix below.

## 11. Homepage Domain — 2 agreed tables (adjustable baseline)

**Decision status:** All 14 Homepage decisions were accepted on 2026-12-04 as the current implementation baseline. The project owner explicitly expects this design to evolve during implementation. Preserve the four-section approach for now; record any later changes and their rationale rather than treating this baseline as an immutable requirement. Physical DDL, exact DTOs and performance characteristics remain subject to final review and verification.

### 11.1 Scope and section providers

The homepage is server-driven: section ordering, enablement and item limits come from PostgreSQL; independent providers obtain content from the database. The frontend consumes one aggregated public response rather than issuing separate initial requests per section. Providers are modules/services in the existing Go modular monolith, not separately deployed microservices.

| Section type | Provider | Data source and selection |
|---|---|---|
| `HERO_BANNERS` | BannerProvider | Active banners within their publication window, ordered by configured sort order |
| `BEST_SELLERS` | BestSellersProvider | Completed purchases in the preceding 30 days, ranked by sold units per purchasable product |
| `DEALS` | DealsProvider | Purchasable products with valid reference prices and matching currency, ranked by computed discount of at least 10% |
| `NEW_ARRIVALS` | NewArrivalsProvider | Purchasable published products ordered by product creation date descending, not game release date |

```mermaid
flowchart TD
    A[React Homepage] --> B[GET /api/v1/homepage]
    B --> C[Homepage Aggregator]
    C --> D[Section Configuration Repository]
    C --> E[Banner Provider]
    C --> F[Best Sellers Provider]
    C --> G[Deals Provider]
    C --> H[New Arrivals Provider]
    D --> I[(PostgreSQL)]
    E --> I
    F --> I
    G --> I
    H --> I
```

### 11.2 Working table definitions

**`homepage_sections`** — configuration of enabled sections.

| Field | Type | Constraints / meaning |
|---|---|---|
| `id` | UUID | PK |
| `code` | VARCHAR(50) | UNIQUE, NOT NULL; stable section identity |
| `section_type` | HomepageSectionType | NOT NULL; HERO_BANNERS, BEST_SELLERS, DEALS, NEW_ARRIVALS |
| `title_key` | VARCHAR(150) | Nullable; recognized i18n key |
| `sort_order` | INTEGER | NOT NULL, non-negative |
| `items_limit` | INTEGER | NOT NULL, positive |
| `is_active` | BOOLEAN | NOT NULL |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |

Initial configuration (seed values, adjustable):

| Code | Type | Sort order | Items limit | Active |
|---|---|---:|---:|---|
| hero | HERO_BANNERS | 10 | 4 | true |
| best-sellers | BEST_SELLERS | 20 | 12 | true |
| deals | DEALS | 30 | 12 | true |
| new-arrivals | NEW_ARRIVALS | 40 | 12 | true |

**`banners`** — seeded marketing content associated with a homepage section.

| Field | Type | Constraints / meaning |
|---|---|---|
| `id` | UUID | PK |
| `section_id` | UUID | FK → homepage_sections, NOT NULL |
| `title` | VARCHAR(150) | NOT NULL |
| `description` | TEXT | Nullable |
| `image_url` | TEXT | NOT NULL; self-generated artwork |
| `target_path` | TEXT | NOT NULL; validated internal application route |
| `sort_order` | INTEGER | NOT NULL, non-negative |
| `is_active` | BOOLEAN | NOT NULL |
| `starts_at` | TIMESTAMPTZ | Nullable; optional publication start |
| `ends_at` | TIMESTAMPTZ | Nullable; optional publication end |
| `created_at` | TIMESTAMPTZ | NOT NULL |
| `updated_at` | TIMESTAMPTZ | NOT NULL |

A section can have zero or more banners. Validate banner association with the HERO_BANNERS section type. Enforce valid publication ranges when both bounds are present; finalize inclusivity and deletion policy at review. Filter by current time on read, with no scheduled publication job. Titles and descriptions are database content; system headings and UI messages use i18n. Validate internal targets and artwork paths; no arbitrary external redirects. No admin UI or content-management API is planned.

### 11.3 Derived product collections

- **Best Sellers:** aggregate `SUM(order_items.quantity)` over completed orders in the last 30 days through `order_items → offers → products`. Rank at Product (sellable variant) level. Only currently purchasable products qualify. Add a deterministic tie-breaker. Do not invent sales counts or create a `best_sellers` table. Seed consistent historical orders, payments, order-item/key allocations and SOLD keys for demonstration; empty sales data produces an empty section, not false popularity.
- **Top Deals:** use `products.reference_price_minor` and its currency together with the shared minimum purchasable offer price. Require positive reference price, matching currency and at least 10% discount. Compute `(reference - current) / reference × 100`; exclude missing references, unavailable products and nonqualifying prices. Rank by discount with deterministic tie-breakers. Do not persist the percentage or create a `deals` table. Finalize exact integer arithmetic, display rounding and overflow bounds in technical review.
- **New Arrivals:** use published, purchasable products ordered by `products.created_at DESC, products.id DESC`. No separate table or counters. This means recently added marketplace variants, not recently released games.
- All product providers reuse shared marketplace eligibility and pricing rules and the `ProductSummary` read model; no independent definitions of available stock or minimum price. Apply section limits after filtering/ranking and avoid duplicate products within a collection.

### 11.4 API and frontend behavior

Public endpoint: `GET /api/v1/homepage`. The aggregator loads active section configuration, dispatches recognized providers and returns ordered sections. Conceptual response:

```json
{
  "sections": [
    {"code": "hero", "type": "HERO_BANNERS", "items": []},
    {"code": "best-sellers", "type": "BEST_SELLERS", "titleKey": "homepage.bestSellers", "items": []},
    {"code": "deals", "type": "DEALS", "titleKey": "homepage.deals", "items": []},
    {"code": "new-arrivals", "type": "NEW_ARRIVALS", "titleKey": "homepage.newArrivals", "items": []}
  ]
}
```

This is illustrative, not the final OpenAPI schema. Use typed banner DTOs and reusable ProductSummary DTOs, with TypeScript discriminated unions by section type. Use recognized translation keys and shared components. Empty successful sections are omitted from display; a failed provider is logged and represented by an explicit unavailable state, not silently reported as empty. Finalize the partial-failure contract and whole-endpoint failure handling in review.

### 11.5 Performance, scope boundaries and acceptance

- One aggregated initial frontend request, cached via the existing TanStack Query client (initial proposed stale time: 60 seconds). Reuse product-card components and avoid N+1 queries. Keep cart/checkout authoritative regardless of cached homepage data.
- Provider queries are bounded and set-based. Introduce parallel execution, additional indexes or other optimizations only when justified by measurement. No Redis, materialized views, dedicated analytics tables, background jobs or separate deployments at this stage.
- No personalized recommendations, trending algorithm, browsing-history tracking or user tracking. Generated artwork and seeded content are sufficient.
- Verify database-driven section ordering/enablement/limits, publication windows, ranking and price eligibility, empty versus failed providers, API typing, and the absence of unnecessary initial client requests. The homepage remains an agreed baseline that may be revised as UI and query implementation provide evidence.

## 12. Current combined ERD — 25 tables

```mermaid
erDiagram
    CATALOG_ITEMS ||--o{ PRODUCTS : contains
    CATALOG_ITEMS ||--o| GAME_DETAILS : describes
    CATALOG_ITEMS ||--o{ CATALOG_ITEM_IMAGES : contains
    CATALOG_ITEMS ||--o{ CATALOG_ITEM_GENRES : classified
    GENRES ||--o{ CATALOG_ITEM_GENRES : references
    PLATFORMS ||--o{ PRODUCTS : supports
    REGIONS ||--o{ PRODUCTS : restricts
    PRODUCTS ||--o| GAME_VARIANTS : extends
    PRODUCTS ||--o| GIFT_CARD_DETAILS : extends
    PRODUCTS ||--o| SUBSCRIPTION_DETAILS : extends
    PRODUCTS ||--o{ OFFERS : has
    SELLERS ||--o{ OFFERS : provides
    OFFERS ||--o{ DIGITAL_KEYS : contains
    USERS ||--o{ SESSIONS : owns
    USERS ||--o| CARTS : owns
    CARTS ||--o{ CART_ITEMS : contains
    OFFERS ||--o{ CART_ITEMS : selected
    USERS ||--o{ ORDERS : purchases
    ORDERS ||--|{ ORDER_ITEMS : contains
    ORDERS ||--|| PAYMENTS : paid_by
    OFFERS ||--o{ ORDER_ITEMS : purchased
    ORDER_ITEMS ||--|{ ORDER_ITEM_KEYS : allocates
    DIGITAL_KEYS ||--o| ORDER_ITEM_KEYS : assigned
    USERS ||--o{ IDEMPOTENCY_RECORDS : executes
    HOMEPAGE_SECTIONS ||--o{ BANNERS : contains
```

The optional subtype cardinalities above represent the current conceptual shape, not permission to attach multiple conflicting detail types. Exact type-specific requirements are pending. Twenty-five is the current planned table count: 24 domain tables (11 Catalog, 2 Marketplace, 1 Inventory, 2 Identity, 2 Cart, 4 Orders & Payments, 2 Homepage) plus 1 technical idempotency table, excluding migration bookkeeping; none of these tables has been implemented in this design session.

## 13. Task 002 — design roadmap and review checklist

All six domain blocks have been accepted. The final review is recorded in Section 17; the following checklist is retained as the design history and implementation verification scope.

| Step | Scope | Deliverable / exit gate |
|---|---|---|
| 002.1 Catalog | 11 tables, variant model, references and artwork | Concept agreed; finalize details at 002.7 |
| 002.2 Marketplace & Inventory | Sellers, offers, keys; pricing, stock and historical access | Confirm working proposals and reconcile invariants |
| 002.3 Identity & Authentication | Buyer `users`, `sessions`; email, Argon2id, server-side sessions, cookies, CSRF and ownership | Agreed; finalize physical DDL and CSRF recovery contract at review |
| Cross-cutting security | Strict external input validation, field-specific normalization, safe decoding and authorization | Agreed; apply to every remaining design and implementation milestone |
| 002.4 Cart | Guest and account cart; `carts`, `cart_items`; quantities, merge, price changes | Agreed; shared idempotency design in Section 10; finalize merge retry lifecycle and exact API contract |
| 002.5 Orders & Checkout | `orders`, `order_items`, `payments`, `order_item_keys`, `idempotency_records` | Agreed; verify physical schema, locking, quote contract, replay encoding and real PostgreSQL acceptance tests during implementation |
| 002.6 Homepage | `homepage_sections`, `banners`; Hero Banners, Best Sellers, Deals, New Arrivals | Agreed adjustable baseline; finalize provider DTOs, constraints, query semantics and verification at 002.7 |
| 002.7 Final Database Design Review | All domains and cross-domain consistency | Final ERD, columns, PK/FK, enum and money conventions, constraints, indexes, seed strategy, migration order and API impacts |

Review especially:

- UUID vs BIGINT identities and generation strategy; exact nullability, slugs/SKU uniqueness, timestamp conventions, enum implementation and allowed value transitions.
- Enforcing subtype correctness and product variant uniqueness without JSON attributes; publication rules and handling of DLC/software; reference price/currency pairing and activation instructions placement.
- Confirmation of seller feedback representation, one-offer-per-seller/product, EUR settlement, digital-key status model and uniqueness constraints.
- Referential integrity for the key/order/offer association; immutable historical snapshots; prevention of double sales and unauthorized access.
- Decide whether seller logo/platform icon assets are needed, naming of the shared image path field, and practical scope for generated illustrations.
- Finalize Identity email uniqueness, session digest/timestamp constraints, cleanup policy, CSRF recovery across reloads/tabs and auth error contract; carry input validation and ownership rules into every module.
- Review Cart quantity constraints, version semantics, lock ordering with checkout, current-price and unavailable-line display semantics, merge retry/account-switch/multi-tab behavior, and shared idempotency storage.
- Review checkout quote canonical encoding/secret management, shared idempotency response representation and cleanup races, exact payment simulation enum, numerical bounds, ownership, FK enforcement of key/offer consistency and the shared lock protocol.
- Review homepage section type consistency, valid banner windows and internal targets, deterministic ordering, item limits, ranking tie-breakers, safe discount arithmetic, provider failure contract and reproducible historical seed data. Keep the four-section baseline adjustable during implementation.
- Review the earlier V3 `DATABASE.md`, `API.md`, `ARCHITECTURE.md`, `DECISIONS.md` and `ROADMAP.md` for conflicting assumptions. Do not copy their old flat product schema or implicit stock model into migrations. The no-JSON rule applies to product-specific relational attributes; any unrelated JSON usage must be evaluated separately rather than silently approved.

## 14. Implementation roadmap after design approval

Keep milestones small, independently verifiable and ordered by dependency. The implementation sequence may be adjusted to respect the seven-day assignment deadline; avoid infrastructure-only work that delays a functioning purchase flow.

| Milestone | Work | Acceptance gate |
|---|---|---|
| 003 Database & data access foundation | Approved SQL migrations, pgx connection integration, sqlc queries, typed mappings, repeatable seeds | Clean disposable PostgreSQL instance migrates and seeds reproducibly. Constraints and database connectivity verified directly. |
| 004 UI foundation (parallel with 003 where useful) | Reuse existing CSS tokens, small shared components, responsive layouts, i18n and shared API errors | Working primitives and layout without replacing audited CSS or hardcoding UI text |
| 005 Catalog & Homepage vertical slice | Catalog read models, server-driven homepage providers, product grid and filters | Four configured dynamic sections backed by independent providers; seeded products and derived prices displayed via API; one aggregated initial request; no hardcoded homepage content or N+1 |
| 006 Search & filtering | Name search with partial/typo support, pagination, sorting, debounced client input and query caching | Deterministic relevance and tested filter combinations; no avoidable duplicate requests |
| 007 Product details & seller offers | Variant details, seller comparison, offer selection, availability | Buyer selects the correct offer; inactive/sold-out offers cannot be purchased |
| 008 Authentication | Registration, login/logout, session protection, owner checks | Unauthorized access rejected by server; tests for session/security behavior |
| 009 Cart | Guest/account cart and merge; quantity/update/remove; current price/stock | Guest persistence and idempotent merge verified; buyer controls only their own cart; no lost updates; deletion does not change commercial data or inventory |
| 010 Checkout & Orders | Simulated payment, atomic allocation, idempotency, historical snapshots and key retrieval | Success delivers keys; failed payment leaves stock intact; last-key concurrency, replay and ownership tests pass |
| 011 QA & deployment | Unit/integration/E2E, responsive/accessibility, network/render review, public hosting and persistent DB | Verified public signup/search/purchase/history flow; HTTPS and deploy configuration validated |
| 012 Delivery | README, reviewer report, repository URL, deployed URL and complete AI history or share link | Required submission deliverables present and independently usable |

Verify free-tier deployment feasibility, PostgreSQL persistence and `pg_trgm` support early, not only at milestone 011. Do not introduce GitHub workflows, real payments or seller/admin features unless the agreed scope is explicitly revised.

## 15. Seed and test scenarios

Working dataset proposal: approximately 60 catalog items, 120 product variants, 12 sellers, 250 offers and 2,000 synthetic keys. These are adjustable targets, not acceptance thresholds. Start with a smaller deterministic fixture that covers all scenarios before expanding data volume and artwork.

Include several product types, variants differing in platform/region, multi-genre games, similarly named items, several competing offers, inactive sellers/offers, zero-stock offers, unavailable products, and optional reference prices. Generate stable synthetic IDs and key strings. Do not seed sold keys without consistent historical purchases once the Orders schema exists. Do not reset a deployed database automatically. Include four configured homepage sections, self-generated banner artwork, active/inactive and scheduled banners, recent completed purchases with consistent allocations, eligible/ineligible reference prices and varied product creation dates.

Minimum future verification scenarios:

| Scenario | Expected result |
|---|---|
| Offer price ownership | Product's displayed minimum excludes unavailable offers |
| Filtering | Platform, region, type, genre and price produce consistent non-duplicated results |
| Inventory | Available count excludes sold and invalid keys |
| Cart removal | Only cart state changes |
| Stale price / unavailable offer | Checkout rejects stale or invalid selection; buyer can review and retry |
| Concurrent last-key purchase | Exactly one successful allocation; no duplicate key |
| Simulated payment failure | No inventory loss or successful order |
| Retry with same idempotency key | No second order or second allocation |
| Seller/offer deactivated after purchase | Owner retains historical order and key access |
| Other user's order/key | Server denies access; no key leaks in public responses or logs |
| Valid registration | User and initial session created atomically; buyer signed in |
| Duplicate or case-variant email / concurrent signup | At most one canonical account created |
| Password boundary / valid Unicode and spaces | Reject invalid length; preserve valid password contents |
| Valid login / wrong password / unknown email | Fresh session on success; identical generic credential failure otherwise |
| Inactive user, expired or revoked session | Protected access denied |
| Multiple independent sessions / logout | Only the current session is revoked |
| Missing/invalid CSRF or untrusted origin | State-changing request rejected |
| Reload and multiple tabs | CSRF recovery works without exposing session credentials |
| Account switch / backend connection error | No cross-account cached data leakage; network error is distinct from logout |
| Unexpected JSON fields, duplicates, malformed or oversized input | Reject without mutating state |
| Invalid IDs, quantities, enum, pagination and sorting | Reject outside allowed bounds |
| Injection-like data and unsafe redirect targets | No SQL/HTML execution or external redirect |
| Add the same offer twice / distinct sellers of same product | Add quantity to existing line / keep distinct offer lines |
| PATCH absolute quantity / quantity zero / invalid stock | Update valid quantity; reject invalid updates; DELETE removes |
| Quantity, distinct-line and total limits | Reject or explicitly report limited merge additions; no silent mutation |
| Guest reload / malformed stored cart | Restore valid state; safely handle invalid data |
| Guest preview | Batched live metadata and eligibility, no database mutation |
| Guest/account merge with overlapping offers | Sum eligible quantities and preserve existing account items |
| Merge with unavailable offers or insufficient stock | Report skipped/partial quantities; preserve existing lines |
| Lost merge response / identical retry / altered replay | Preserve guest snapshot until confirmation; apply exactly once; reject changed payload |
| Concurrent first cart creation / concurrent cart updates | One cart per user; no lost mutations |
| Remove/clear cart | No changes to offers, sellers or key inventory |
| Price change after add / reduced stock / deactivation | Current price and availability returned; invalid checkout blocked |
| Cart modified on another device | Version advances; stale checkout detected |
| Foreign cart resource / client-supplied price or owner | Reject unauthorized or unexpected input |
| Logout or account switch | Clear private query state; never copy account cart to guest storage |
| Valid checkout, multiple sellers and multiple keys | Exactly one complete order/payment; quantities and assigned keys match |
| Tampered, expired or foreign quote | Rejected before new purchase |
| Price increases or decreases, even with same aggregate total | New confirmation required |
| Stale cart version | New quote required |
| Concurrent checkout of same cart with different keys | At most one successful purchase of the same cart state |
| Concurrent identical idempotency requests / changed payload | Original outcome replayed / conflict |
| Lost response after checkout commit, retry after quote expiry | Same order returned, no new allocation |
| Decline replay / deliberate new payment attempt | No commercial mutation on decline; new intent uses new key |
| Failure at order, key allocation, payment or cart update stage | Complete rollback; no orphan or partial records |
| Historical seller/product rename or offer price change | Original order snapshot preserved |
| Foreign order/key request, logout or view close | Access denied or sensitive temporary data cleared |
| Key retrieval response / logs / idempotency payload | No-store response; no unauthorized key exposure or persistent secret storage |
| Lock contention, deadlock and cleanup races | Bounded wait/retry, preserved integrity and no duplicate mutation |
| Disabled/reordered homepage sections and configured limits | Response respects database configuration and deterministic ordering |
| Active, future, expired and open-ended banners | Only active banners within valid windows displayed |
| Unsafe banner target / invalid date range | Rejected by validation or constraints |
| Best Sellers with completed purchases within/outside 30-day window | Rank by purchased quantity within window; exclude unavailable variants and false popularity |
| Deals with missing/mismatched reference currency or unavailable stock | Exclude nonqualifying products; compute from shared lowest available price |
| Discount exactly 10% / below threshold | Include exact threshold; exclude below threshold |
| New Arrivals with equal creation timestamps | Stable newest-first ordering with deterministic tie-breaker |
| No eligible products or no sales | Empty section hidden; no fabricated content |
| One provider fails | Explicit unavailable state and safe logging; other successful sections remain usable |
| Homepage initial load | One aggregated frontend request; bounded set-based provider queries and shared pricing |

## 16. Task 003 design handoff

Section 17 was the design handoff for **Task 003 — Database & Data Access Foundation**. The project now tracks the implemented migrations, seeds, pgx/sqlc and database verification in the [implementation report](IMPLEMENTATION_REPORT.md). The Homepage baseline may evolve in its dedicated milestone.

No new source files, migrations, tables, API endpoints or tests have been implemented by this document. The previously reported Task 001 foundation is unchanged.

## 17. Final database review — implementation baseline (Task 002.7)

**Status:** conceptual design is complete; the owner accepted the six domain blocks and requested a final consolidation. The following physical and operational defaults are the assistant's final-review recommendations for Task 003, not separately user-approved implementation results. They supersede conflicting *working proposals* above. Keep 25 application tables; no additional business scope. Verify the actual DDL, SQL queries, migrations and runtime behavior before marking Task 003 complete. Any necessary departure must be documented and justified.

### 17.1 Physical conventions

- PostgreSQL 18, UUID domain identifiers (`DEFAULT gen_random_uuid()` for ordinary rows; stable explicit UUIDs in seeds). Association tables keep their composite keys. `orders.order_number` uses `BIGINT GENERATED ALWAYS AS IDENTITY UNIQUE`; sequence gaps are valid. Use plural snake_case tables/columns and explicit, consistently named constraints. Required columns are NOT NULL; nullable fields remain as specified above.
- `TIMESTAMPTZ` for instants, UTC API serialization; `DATE` for release date. Default creation/update timestamps to `now()` and update `updated_at` explicitly on actual mutations; no generic timestamp-trigger framework. Dates must have meaningful ordering (expiry after creation, revocation/sale not before creation). No timestamp-based CHECK comparing with current time.
- Use PostgreSQL named ENUM types for agreed finite status/type/unit/operation values; use fixed-value CHECKs for single-value order/payment states/provider and settlement currency. Map database values to Go domain types and API enums explicitly. Preserve all agreed values, with `paymentSimulation` using `SUCCESS` or `DECLINE` in the proposed API contract.
- EUR-only sale, reference (when present), order and payment prices; use `BIGINT` minor units. Gift-card face value is separate; seed EUR and USD denominations, with an explicit allowlist of supported face-value currencies. Require reference price and currency to be both NULL or both non-NULL, with positive amount and EUR currency when present. Do not equate missing price to zero. Use bounded integer arithmetic and safe JSON numbers; recommended technical ceiling of 1,000,000,000 minor units per unit/face value, far above demo needs and safe for 100-unit carts. Validate totals and multiplication in Go and DB. Keep all limits centralized and document any adjustments.
- Use case-normalized codes/slugs/SKUs, nonblank required text, explicit length bounds; uniqueness of item slug, product slug, SKU, platform/region/genre codes and homepage section code. Use `image_url` consistently for catalog artwork and banners, with repository-relative public asset paths; no product-level cover. Seller logos/platform icons stay optional, not prerequisites for Task 003. Activation guidance can use the existing descriptive content; no activation-instructions subsystem or additional column required for this baseline.

### 17.2 Catalog subtype and eligibility rules

| CatalogItem type | CatalogItem detail | Product detail |
|---|---|---|
| GAME | Exactly one `game_details` | Exactly one `game_variants` |
| DLC | Optional `game_details` (descriptive metadata only) | Exactly one `game_variants` (edition, including Standard) |
| GIFT_CARD | No `game_details` | Exactly one `gift_card_details` |
| SUBSCRIPTION | No `game_details` | Exactly one `subscription_details` |
| SOFTWARE | No `game_details` | No specialized product detail in MVP |

Each variant may have only its applicable subtype row. DRAFT data may be incomplete while being prepared, but published data must have the required details, and conflicting details are invalid at any state. Use PK/FK for at-most-one subtype row. The additional type compatibility, required details and semantic variant uniqueness checks span tables; enforce with transactional seed/maintenance validation and a repeatable integrity audit, not a cross-table CHECK. No public catalog writer exists. For MVP do not add EAV, duplicate discriminator columns or a generic trigger framework solely for these rules. If a catalog writer is introduced later, it must enforce these invariants transactionally (or use explicit database constraint triggers). The application must not treat a malformed published variant as purchasable; fail safe and report invalid seed data. Keep catalog item product type and variant identity stable after publication/purchase; change the catalog via a new variant where necessary.

Semantic identity for audit: catalog item + platform + region + normalized edition (GAME/DLC), face-value amount and currency (GIFT_CARD), canonical duration (SUBSCRIPTION; normalize equivalent 12-month/1-year denominations), or no extra dimension (SOFTWARE). Require unique semantic variants within each catalog item in seeds and controlled maintenance; SKU uniqueness alone is not proof of semantic uniqueness. For future catalog writes, lock the parent before checking/creating a variant. Require one cover per published catalog item in seed audit; a partial UNIQUE index for `image_type = 'COVER'` prevents duplicate cover rows. Use a single shared catalog eligibility read path; published item/product, active platform/region, active seller/offer, enough AVAILABLE keys. Inactive references prevent current purchase; history remains accessible. Published products may remain visible as unavailable if no purchasable offers exist; exclude unpublished or inactive-reference variants from public listing. Exact public DTO visibility is finalized in the API contract.

### 17.3 Database constraints, ownership and deletion

Keep the seller feedback counts (nonnegative, positive <= total), one offer per product/seller, global unique synthetic key value and the AVAILABLE/SOLD/INVALID states. `CHECK ((status = 'SOLD') = (sold_at IS NOT NULL))` plus timestamp ordering. Restrict transition to SOLD to successful checkout; never return SOLD or INVALID keys to AVAILABLE. No DB trigger promises absolute immutability against a privileged administrator.

Use composite FKs to enforce that a key assigned to an order line comes from that line's offer, not just that each ID exists. Add `offer_id UUID NOT NULL` to `order_item_keys` and supporting UNIQUE `(id, offer_id)` on both `order_items` and `digital_keys`; use FK `(order_item_id, offer_id)` to `order_items(id, offer_id)` and FK `(digital_key_id, offer_id)` to `digital_keys(id, offer_id)`, both RESTRICT. Retain the assignment composite PK and UNIQUE `digital_key_id`. These supporting unique constraints are intentional, not accidental index duplication. The agreed 25-table count is unchanged. The shared checkout transaction and integrity audit guarantee exact assigned count, SOLD state, line/order sums and one successful equal-amount payment; a standard CHECK cannot enforce cross-table aggregates. Test both direct SQL constraint violations and application transaction invariants separately.

FK deletion policy (parent → dependent):

| Parent | Dependent | Policy |
|---|---|---|
| catalog_items | products | RESTRICT |
| catalog_items | game_details, catalog_item_genres, catalog_item_images | CASCADE |
| products | game_variants, gift_card_details, subscription_details | CASCADE |
| platforms, regions | products | RESTRICT |
| genres | catalog_item_genres | RESTRICT |
| products, sellers | offers | RESTRICT |
| offers | digital_keys, cart_items, order_items | RESTRICT |
| users | sessions, carts, idempotency_records | CASCADE |
| carts | cart_items | CASCADE |
| users | orders | RESTRICT |
| orders | order_items, payments | RESTRICT |
| order_items, digital_keys | order_item_keys | RESTRICT (composite FKs above) |
| homepage_sections | banners | CASCADE |

No buyer API for account deletion or commercial/history mutation. Prefer deactivation for catalog/marketplace records. Restrict runtime DB privileges to necessary DML where deployment permits; migration owner is separate from application role when feasible. Explicitly document if host limitations prevent role separation. Owner-only order/key retrieval must ignore current publication or seller activity. No real activation codes, passwords or secret tokens in seed data or logs.

### 17.4 Authentication, cart and replay technical closure

- Store canonical lowercased, trimmed email in `users.email` with UNIQUE and canonical-form CHECK; use a consistent ASCII email identity policy for MVP, reject unsupported internationalized email formats rather than silently change them. Preserve password Unicode and whitespace. Session and CSRF digests are BYTEA with octet_length = 32; token digest UNIQUE. `expires_at > created_at`; revoked_at NULL or >= created_at. Index session expiry and user lookup. Argon2id parameters and cookie policy remain as agreed.
- CSRF recovery default: derive a stable session-bound token with HMAC-SHA256 using a separate server CSRF secret and the raw random session token (with version/purpose separation). Store its SHA-256 digest in `sessions.csrf_token_hash`; return the derived token in authenticated `/auth/me` as well as login/register, with no-store. Recompute from the authenticated HttpOnly cookie on reload without revealing the session token or rotating CSRF tokens across tabs. Validate header digest constant-time; strict configured Origin for unsafe methods. Keep secrets stable for active sessions; rotation can require session reauthentication. Verify cookie, origin and multi-tab behavior before release. This is a recommended completion of the previously pending recovery detail, not an implemented mechanism.
- Cart `quantity` CHECK 1..10; 50 distinct/100 total limits under cart lock; initial price snapshot stays unchanged. `version` never decreases; increments only for actual content changes. GET of a missing cart is logical empty, not a write. Absolute PATCH and DELETE are not additive. Permit reductions/removals even when a line is currently unavailable. Guest preview returns missing/unavailable entries with reason; exclude unavailable lines from purchasable subtotal and block confirmation until all lines are valid. Apply deterministic availability precedence: missing/unpublished/inactive reference product, inactive seller, inactive offer, no stock, insufficient stock, available. Missing offer may use a separate `OFFER_NOT_FOUND` issue code (define in shared API contract).
- Merge processes a stable input order (offer UUID order) under the account-cart lock, limits added quantities only and reports rejected quantities. Persist pending merge/add retry identity and its exact canonical intent separately from the guest cart's item list, account-scoped, bounded to the retry window; preserve pending guest snapshot on lost response. Prevent edits of the merging snapshot until resolved; detect competing tab updates, refresh authoritative cart, and clear only the confirmed processed snapshot. Never replay a pending operation into a different account. After expiration or uncertain account/reload state, reconcile before any new mutation, not automatic retry with a new key. Keep checkout confirmation key/quote in transient account-scoped memory; if lost on reload, reconcile cart and order history before a new deliberate quote/confirmation.
- Keep `idempotency_records` with scoped UNIQUE, 32-byte request digest, paired response status/payload (both NULL during uncommitted claim, both present on completion), valid HTTP status and bounded non-secret BYTEA response serialization. Use a documented versioned response format; no JSON/JSONB business attribute store. Store only necessary safe outcome DTOs; checkout success records order metadata without keys. Replay before quote/current cart checks, but after authentication, CSRF and request fingerprint validation. Reconcile stale cart responses with fresh GET rather than replace newer cache. Retain records 24h (cart), 7d (checkout); use bounded cleanup of committed expired records, no deletion of an in-flight claim, lock/unique constraints for races, and document finite retry guarantees. No permanent exactly-once promise beyond retention. No automatic new key after ambiguous failure.
- Quote signature HMAC-SHA256 with a dedicated environment secret, versioned purpose-bound canonical payload, URL-safe encoding and strict size/expiry checks (5 min). Bind exact buyer/cart/version and line prices/quantities. Quote is not confidential, not a reservation. Recheck every line including price decreases. Reject malformed/foreign quotes safely. `DECLINE` commits only its idempotency outcome, no successful order/payment/inventory/cart mutation.
- Global lock order refinement: idempotency claim → user (shared row lock for active-account check where needed) → cart → catalog items → platforms → regions → products → sellers → offers → digital keys. Lock distinct IDs in stable ascending order within each group. Use shared row locks that block updates of checked facts (e.g. FOR SHARE), exclusive locks for cart, offer serialization and key writes (FOR UPDATE). All checkout reads of commercial conditions and stock are revalidated in fresh statements after relevant locks; lock timeouts bounded. Use READ COMMITTED; no SKIP LOCKED. Acquire/lock the same cart for every account cart mutation, including concurrent creation, and avoid inverted locks in manual maintenance. A transaction-scoped repository handle is mandatory. DB privilege checks, data audits and real PostgreSQL concurrency tests are separate from design approval.

### 17.5 Homepage and query plan

Keep four configured section types and independent providers. Banner FK ensures section existence; seed/maintenance validation and audit enforce HERO_BANNERS-only association. Banner window is half-open: `starts_at <= now < ends_at` when bounds exist; require end > start when both present. Use internal allowlisted target paths and recognized i18n title keys; no open redirects. Section order `(sort_order, id)`, banner order `(sort_order, id)`; use positive bounded items_limit (recommended max 48). Best Sellers use sum of completed order quantities in the last 30 days, tie by product ID; only available variants. Deals require matching EUR reference price and at least 10% discount, using integer arithmetic, stable tie by product ID. New Arrivals use `(created_at DESC, id DESC)`. Preserve explicit provider failure state; if configuration fails, return safe endpoint error. Do not pretend failed providers returned empty collections. All public product queries share eligibility and pricing; use batched reads, no per-card N+1. Homepage remains adjustable as agreed.

Initial index candidates (PK/UNIQUE indexes implicit unless stated): products by catalog_item_id/platform_id/region_id and `(created_at DESC, id DESC)`; reverse genre `(genre_id, catalog_item_id)`; catalog images `(catalog_item_id, sort_order, id)`; GIN trigram indexes on `lower(catalog_items.name)` and `lower(products.name)`; offers `(product_id, price_minor)` and seller_id; digital_keys offer_id and partial `(offer_id, id) WHERE status = 'AVAILABLE'`; sessions user_id/expires_at; cart_items offer_id; orders `(user_id, created_at DESC, id DESC)` and candidate date index for bestseller window; order_items offer_id; idempotency expiry; banners `(section_id, sort_order, id)`. Add the necessary composite FK support indexes from 17.3. Start with meaningful FK/query indexes, no duplicate prefix indexes without justification. Use `pg_trgm` with parameterized escaped LIKE for exact/prefix/substring and bounded fuzzy search; short 1–2 character search uses prefix only. Verify SQL plans with representative seed volumes; sequential scans on tiny tables are not a failure. No Redis, materialized views or extra search service.

### 17.6 Dependency-ordered migrations and seed strategy 

| Migration group | Objects | Running table count |
|---|---|---:|
| 001 | `pg_trgm`, named enum types; platforms, regions, genres | 3 |
| 002 | catalog_items, products, game_details, game_variants, gift_card_details, subscription_details, catalog_item_genres, catalog_item_images | 11 |
| 003 | sellers, offers, digital_keys | 14 |
| 004 | users, sessions | 16 |
| 005 | carts, cart_items | 18 |
| 006 | orders, order_items, payments, order_item_keys, idempotency_records | 23 |
| 007 | homepage_sections, banners | 25 |

Group constraints and essential indexes with their owning tables. Apply the pinned Goose migrations explicitly and keep migration bookkeeping outside the 25-table count. The protected verification runner checks database identity before running down migrations in reverse dependency order. sqlc consumes the same migration files and named parameterized queries. Keep generated files separate and regenerate them as needed. Use pgxpool with bounded connection and query lifetimes. Verify connectivity directly without application probe routes.

Seeds are separate from migrations, explicit and repeatable. Start with a small deterministic fixture covering all listed cases; expand toward the previous volume targets only as time permits. Stable IDs and predictable synthetic key values, seed clock/reference date clearly documented (relative 30-day history needs a controlled clock or reproducible fixture timestamp refreshed deliberately). Generate original artwork and keep placeholder assets valid until final artwork arrives. Include no real personal data or activation keys. Seed historical completed orders/payment/allocated SOLD keys consistently, with valid totals and current purchasable stock for bestsellers. Re-running seeds must not reset sold keys or overwrite real user purchases; use a fresh marked DB for disposable verification and the explicit development seed command only on a separately enrolled persistent local database. No public deployment seeding runs automatically. Run cross-table integrity audit after seeds. Test clean migration, rollback/reapply on disposable DB, repeat seed without duplicates or state loss, rejection of constraint violations and persistence across restart.

### 17.7 Documentation reconciliation and Task 003 gate

The archived V3 `docs/DATABASE.md` and `docs/API.md` were inspected and contain outdated assumptions: flat products, implicit inventory availability, one order item per key, separate checkout/merge request tables, JSONB homepage config, PUT cart updates, `/checkout` confirmation and key values in ordinary order details. Replace those assumptions with this roadmap's 25-table model, explicit statuses, quantity-based lines/assignments, shared idempotency, typed homepage settings, POST/PATCH cart operations, `/checkout/confirm` and separate protected keys endpoint. Review archived architecture/decisions and the actual repository versions before editing; the local Task 001 repository itself is not accessible here. Update `DATABASE.md`, `API.md`, `ARCHITECTURE.md`, `DECISIONS.md`, `ROADMAP.md`, `TESTING.md`, `ENGINEERING_STANDARDS.md` and `AGENTS.md` as relevant, and keep OpenAPI/error code contracts consistent. Do not erase working project-specific changes made during Task 001. This roadmap is the domain baseline if earlier drafts disagree.

Task 003 covers migrations, explicit migration and seed commands, pgxpool, sqlc queries and PostgreSQL integration tests for schema, seed, integrity and connection handling. Feature APIs, CSRF/authentication, cart merge and checkout transactions belong to their respective milestones. Record verification evidence and limitations in the implementation report and native AI transcript. Preserve the existing frontend foundation and independent applications.

References for technical review: [PostgreSQL 18 constraints](https://www.postgresql.org/docs/18/ddl-constraints.html), [pg_trgm](https://www.postgresql.org/docs/18/pgtrgm.html), [indexes](https://www.postgresql.org/docs/18/indexes.html). These support database capabilities, not proof that this proposed application has passed tests.
