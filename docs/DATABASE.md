# Database model and invariants

Proposed PostgreSQL schema. UUID primary keys for domain records; `timestamptz` UTC; integer `bigint` cents, EUR only. Migrations define FKs, NOT NULL, check/unique constraints and indexes. Use `ON DELETE RESTRICT` for historical purchase relations; deactivate catalog records rather than deleting them. Session/cart cleanup is separate.

| Table | Essential columns / constraints |
|---|---|
| users | id, normalized_email UNIQUE, password_hash, created_at |
| sessions | id, user_id FK, token_hash UNIQUE, csrf_token_hash, expires_at, created_at |
| products | id, slug UNIQUE, title, description, platform, region, activation_instructions, cover_url, reference_price_cents nullable CHECK >= 0, active, created_at |
| sellers | id, display_name UNIQUE, rating_percent numeric(5,2) CHECK 0..100, active |
| offers | id, product_id FK, seller_id FK, price_cents CHECK > 0, active, UNIQUE(product_id,seller_id) |
| digital_keys | id, offer_id FK, key_value UNIQUE (synthetic only), created_at; availability derived from absence of an order_item referencing it |
| carts | user_id PK/FK, version bigint NOT NULL, updated_at |
| cart_items | user_id FK to carts, offer_id FK, quantity CHECK 1..10, PK(user_id,offer_id) |
| orders | id, user_id FK, total_cents CHECK > 0, currency CHECK = EUR, created_at; committed orders are paid simulated purchases |
| order_items | id, order_id FK, offer_id FK, key_id UNIQUE FK, unit_price_cents CHECK > 0, product_title, seller_name, platform, region snapshots; one row per purchased unit |
| checkout_requests | user_id FK, idempotency_key, request_hash, order_id FK nullable, outcome, PK(user_id,idempotency_key) |
| cart_merge_requests | user_id FK, idempotency_key, request_hash, result JSONB, PK(user_id,idempotency_key) |
| homepage_sections | id, type, title, sort_order, enabled, config JSONB (validated per provider) |
| banners | id, section_id FK, title, image_url, target_path, sort_order, active |

Use composite FK `(key_id, offer_id)` referencing unique `(id, offer_id)` in digital_keys to enforce that order items match their purchased offer. Add index for available-key lookup by offer, order_items(order_id), orders(user_id, created_at), offers(product_id), products(platform,region), and GIN trigram index on lower(title). Indexes are starting points; review actual queries. Product availability and minimum price derive from active offers with unused keys. Do not maintain a second stock counter until needed. Currency, quantities and totals are server-validated; API bounds cents to safe JS integer range.

```mermaid
erDiagram
 USERS ||--o{ SESSIONS : has
 USERS ||--o| CARTS : owns
 CARTS ||--o{ CART_ITEMS : contains
 PRODUCTS ||--o{ OFFERS : has
 SELLERS ||--o{ OFFERS : publishes
 OFFERS ||--o{ DIGITAL_KEYS : stocks
 OFFERS ||--o{ CART_ITEMS : selected
 USERS ||--o{ ORDERS : places
 ORDERS ||--|{ ORDER_ITEMS : contains
 OFFERS ||--o{ ORDER_ITEMS : sold
 DIGITAL_KEYS ||--o| ORDER_ITEMS : allocated
 HOMEPAGE_SECTIONS ||--o{ BANNERS : provides
```

## Checkout concurrency and idempotency

1. In a transaction acquire/create the per-user idempotency record using a unique constraint. Concurrent same-key calls wait/replay; same key with changed request hash is a conflict. An already committed success returns its existing order before checking cart state. Failed simulation may be recorded and replayed; a new attempt requires a new key. Transient DB errors roll back the request record and allow retry with same key.
2. Lock the user's cart row (`FOR UPDATE`); all cart mutations/merge also lock it and increment version. Validate signed quote (user, expiry, version, exact offer IDs/prices/quantities). Verify active seller/product/offer. Lock selected offers in stable ID order; any price or inventory administration follows the same lock protocol. Lock unused key rows by ascending ID. After locks, recheck available keys in a fresh statement under READ COMMITTED; if insufficient, roll back and return stock conflict. Unique key FK usage is a final guard against double allocation.
3. For simulated success create order, snapshot one order item per unit, calculate sum in integer cents, clear cart, increment version, store order ID in idempotency record, commit. For simulated decline allocate nothing and keep cart; persist decline outcome if supported. Never return keys before commit. No partial orders.
4. Order listing returns metadata only. Authenticated owner detail returns purchased synthetic key values; all other access is denied. Avoid recording keys in logs or analytics. This demo stores synthetic keys as text; encryption/key management would be required for real inventory and is explicitly out of scope.

## Seed data

Repeatable, versioned development seeds with stable IDs. Include multiple offers per game, differing region/platform, near-match names, discounted and sold-out offers, finite synthetic inventory and homepage content. No real keys or seller account data. Optional seeded historical paid orders must allocate matching synthetic keys consistently. Never reset deployed data automatically.
