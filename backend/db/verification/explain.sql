\set ON_ERROR_STOP on
SELECT foundation_verify.assert_disposable();

BEGIN;
\ir performance_fixture.sql
\ir ../audit.sql

SELECT gin_clean_pending_list('catalog_items_name_trgm_idx'),
       gin_clean_pending_list('products_name_trgm_idx');
ANALYZE catalog_items, products, game_details, game_variants, gift_card_details,
    subscription_details, catalog_item_images, sellers, offers, digital_keys;

SELECT format('fixture published items=%s variants=%s sellers=%s active sellers=%s offers=%s active offers=%s',
    (SELECT count(*) FROM catalog_items WHERE slug LIKE 'perf-item-%'),
    (SELECT count(*) FROM products WHERE slug LIKE 'perf-variant-%'),
    (SELECT count(*) FROM sellers WHERE name LIKE 'Performance Seller %'),
    (SELECT count(*) FROM sellers WHERE name LIKE 'Performance Seller %' AND status = 'ACTIVE'),
    (SELECT count(*) FROM verification_offers),
    (SELECT count(*) FROM offers JOIN verification_offers USING (id) WHERE status = 'ACTIVE'));
SELECT format('fixture key status %s=%s', k.status, count(*))
FROM digital_keys k JOIN verification_offers o ON o.id = k.offer_id GROUP BY k.status ORDER BY k.status;
SELECT format('fixture eligible offers with zero stock=%s', count(*))
FROM marketplace_offer_availability a JOIN verification_offers o ON o.id = a.offer_id
WHERE available_quantity = 0;

SELECT 'visible catalog item';
EXPLAIN (ANALYZE, BUFFERS)
SELECT ci.id, ci.product_type, ci.name, ci.slug, ci.description, image.image_url
FROM catalog_visible_items visible JOIN catalog_items ci ON ci.id = visible.id
JOIN catalog_item_images image ON image.catalog_item_id = ci.id AND image.image_type = 'COVER'
WHERE ci.slug = 'perf-item-53';

SELECT 'visible product';
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id, p.name, p.sku, ci.product_type, pl.code, r.code
FROM products p
JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
JOIN catalog_items ci ON ci.id = p.catalog_item_id
JOIN platforms pl ON pl.id = p.platform_id JOIN regions r ON r.id = p.region_id
WHERE p.slug = 'perf-variant-53-1';

SELECT 'product name search';
EXPLAIN (ANALYZE, BUFFERS)
SELECT p.id FROM products p WHERE lower(p.name) LIKE '%aurora expedition%';

SELECT 'catalog item name search';
EXPLAIN (ANALYZE, BUFFERS)
SELECT ci.id FROM catalog_items ci WHERE lower(ci.name) LIKE '%aurora expedition%';

SELECT id AS probe_product FROM products WHERE slug = 'perf-variant-53-1' \gset
SELECT offer_id AS probe_offer FROM marketplace_offer_availability
WHERE product_id = :'probe_product' ORDER BY price_minor, offer_id LIMIT 1 \gset

SELECT 'seller offers';
EXPLAIN (ANALYZE, BUFFERS)
SELECT offer_id, seller_id, seller_name, price_minor, currency_code, positive_feedback_count, total_feedback_count, available_quantity
FROM marketplace_offer_availability WHERE product_id = :'probe_product'
ORDER BY (available_quantity = 0), price_minor, offer_id LIMIT 25;

SELECT 'available-key lookup';
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM digital_keys WHERE offer_id = :'probe_offer' AND status = 'AVAILABLE' ORDER BY id LIMIT 2;

SELECT 'eligible offer stock';
EXPLAIN (ANALYZE, BUFFERS)
SELECT available_quantity FROM marketplace_offer_availability WHERE offer_id = :'probe_offer';

SELECT 'minimum purchasable price';
EXPLAIN (ANALYZE, BUFFERS)
SELECT offer_id, price_minor, currency_code
FROM marketplace_offer_availability WHERE product_id = :'probe_product' AND available_quantity > 0
ORDER BY price_minor, offer_id LIMIT 1;

SELECT 'batched visible catalog and minimum prices';
EXPLAIN (ANALYZE, BUFFERS)
WITH batch AS MATERIALIZED (
    SELECT p.id, p.name FROM products p
    JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
    WHERE lower(p.name) LIKE '%aurora expedition%' ORDER BY p.id LIMIT 24
)
SELECT batch.id, batch.name, min(offer.price_minor)
FROM batch LEFT JOIN marketplace_offer_availability offer
     ON offer.product_id = batch.id AND offer.available_quantity > 0
GROUP BY batch.id, batch.name ORDER BY batch.id;

SELECT 'checkout key allocation for one line';
EXPLAIN (ANALYZE, BUFFERS)
SELECT id FROM digital_keys WHERE offer_id = :'probe_offer' AND status = 'AVAILABLE'
ORDER BY id LIMIT 2 FOR UPDATE;

SELECT user_id AS probe_buyer FROM orders ORDER BY created_at DESC, id DESC LIMIT 1 \gset
SELECT 'checkout owner order history';
EXPLAIN (ANALYZE, BUFFERS)
SELECT id, order_number, total_minor, currency_code, status, created_at
FROM orders WHERE user_id = :'probe_buyer'
ORDER BY created_at DESC, id DESC LIMIT 21;

ROLLBACK;
