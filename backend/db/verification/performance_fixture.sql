\set ON_ERROR_STOP on
SELECT foundation_verify.assert_disposable();
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;

INSERT INTO catalog_items (product_type, name, slug, description, status)
SELECT (ARRAY['GAME','DLC','GIFT_CARD','SUBSCRIPTION','SOFTWARE']::product_type[])[1 + n % 5],
       CASE WHEN n % 53 = 0 THEN 'Aurora Expedition ' ELSE 'Catalog Voyage ' END || n,
       'perf-item-' || n, 'Disposable published plan fixture', 'PUBLISHED'
FROM generate_series(1, 1500) n;

INSERT INTO game_details (catalog_item_id, developer, publisher)
SELECT id, 'Fixture Studio', 'Fixture Press' FROM catalog_items
WHERE slug LIKE 'perf-item-%' AND (product_type = 'GAME' OR (product_type = 'DLC' AND right(slug, 1) IN ('0','2','4','6','8')));

INSERT INTO catalog_item_images (catalog_item_id, image_url, image_type)
SELECT id, '/images/demo-placeholder.png', 'COVER' FROM catalog_items WHERE slug LIKE 'perf-item-%';

INSERT INTO products (catalog_item_id, platform_id, region_id, name, slug, sku,
                      reference_price_minor, reference_currency, status)
SELECT ci.id, pl.id, r.id, ci.name || ' ' || v.edition, replace(ci.slug,'item','variant') || '-' || v.variant,
       replace(ci.slug,'item','sku') || '-' || v.variant, 3000, 'EUR', 'PUBLISHED'
FROM catalog_items ci CROSS JOIN (VALUES (1, 'steam', 'global', 'Standard'), (2, 'console', 'europe', 'Deluxe'))
    v(variant, platform_code, region_code, edition)
JOIN platforms pl ON pl.code = v.platform_code JOIN regions r ON r.code = v.region_code
WHERE ci.slug LIKE 'perf-item-%';

INSERT INTO game_variants (product_id, edition)
SELECT p.id, CASE WHEN right(p.slug,1) = '1' THEN 'Standard' ELSE 'Deluxe' END
FROM products p JOIN catalog_items ci ON ci.id = p.catalog_item_id
WHERE p.slug LIKE 'perf-variant-%' AND ci.product_type IN ('GAME','DLC');

INSERT INTO gift_card_details (product_id, face_value_minor, currency_code)
SELECT p.id, CASE WHEN right(p.slug,1) = '1' THEN 2000 ELSE 2500 END,
       CASE WHEN right(p.slug,1) = '1' THEN 'EUR' ELSE 'USD' END
FROM products p JOIN catalog_items ci ON ci.id = p.catalog_item_id
WHERE p.slug LIKE 'perf-variant-%' AND ci.product_type = 'GIFT_CARD';

INSERT INTO subscription_details (product_id, duration_value, duration_unit)
SELECT p.id, CASE WHEN right(p.slug,1) = '1' THEN 1 ELSE 6 END,
       CASE WHEN right(p.slug,1) = '1' THEN 'YEAR' ELSE 'MONTH' END::subscription_duration_unit
FROM products p JOIN catalog_items ci ON ci.id = p.catalog_item_id
WHERE p.slug LIKE 'perf-variant-%' AND ci.product_type = 'SUBSCRIPTION';

INSERT INTO sellers (name, positive_feedback_count, total_feedback_count, status)
SELECT 'Performance Seller ' || n, n * 9, n * 10,
       CASE WHEN n = 5 THEN 'INACTIVE' ELSE 'ACTIVE' END::seller_status
FROM generate_series(1,5) n;

CREATE TEMP TABLE verification_offers ON COMMIT DROP AS
SELECT gen_random_uuid() AS id, p.id AS product_id, s.id AS seller_id,
       split_part(p.slug,'-',3)::integer + right(s.name,1)::integer AS ordinal
FROM products p CROSS JOIN sellers s
WHERE p.slug LIKE 'perf-variant-%' AND s.name LIKE 'Performance Seller %';

INSERT INTO offers (id, product_id, seller_id, price_minor, status)
SELECT id, product_id, seller_id, 400 + ordinal % 2100,
       CASE WHEN ordinal % 9 = 0 THEN 'INACTIVE' ELSE 'ACTIVE' END::offer_status
FROM verification_offers;

INSERT INTO digital_keys (offer_id, key_value, status)
SELECT o.id, 'DEMO-PERF-' || o.id || '-' || n,
       CASE WHEN n = 1 THEN 'INVALID' ELSE 'AVAILABLE' END::digital_key_status
FROM verification_offers o CROSS JOIN LATERAL generate_series(1, CASE
    WHEN o.ordinal % 6 = 0 THEN 1 ELSE 2 + o.ordinal % 8 END) AS series(n);

-- A small historical sample has sold inventory with complete purchase assignments.
CREATE TEMP TABLE verification_purchases ON COMMIT DROP AS
SELECT offer.id AS offer_id, offer.product_id, offer.seller_id, offer.price_minor,
       gen_random_uuid() AS order_id, gen_random_uuid() AS line_id, gen_random_uuid() AS key_id
FROM verification_offers fixture JOIN offers offer ON offer.id = fixture.id
WHERE fixture.ordinal % 6 = 0 ORDER BY offer.id LIMIT 40;

INSERT INTO digital_keys (id, offer_id, key_value, status, sold_at)
SELECT key_id, offer_id, 'DEMO-PERF-SOLD-' || key_id, 'SOLD', now() FROM verification_purchases;

INSERT INTO orders (id, user_id, total_minor)
SELECT sale.order_id, buyer.id, sale.price_minor FROM verification_purchases sale CROSS JOIN users buyer
WHERE buyer.email = 'fixture-buyer@example.invalid';

INSERT INTO order_items (id, order_id, offer_id, product_name, product_type, platform_name, region_name,
                         seller_name, unit_price_minor, quantity, line_total_minor)
SELECT sale.line_id, sale.order_id, sale.offer_id, p.name, ci.product_type, pl.name, r.name, s.name,
       sale.price_minor, 1, sale.price_minor
FROM verification_purchases sale JOIN products p ON p.id = sale.product_id
JOIN catalog_items ci ON ci.id = p.catalog_item_id JOIN sellers s ON s.id = sale.seller_id
JOIN platforms pl ON pl.id = p.platform_id JOIN regions r ON r.id = p.region_id;

INSERT INTO payments (order_id, amount_minor) SELECT order_id, price_minor FROM verification_purchases;
INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
SELECT line_id, key_id, offer_id FROM verification_purchases;
