\set ON_ERROR_STOP on
BEGIN;
SELECT foundation_devtest.assert_test_instance();
SELECT foundation_development.assert_development();

UPDATE digital_keys SET status = 'SOLD', sold_at = now(), updated_at = now()
WHERE id = '00000009-0000-4000-8000-000000000001' AND status = 'AVAILABLE';

INSERT INTO orders (id, user_id, total_minor)
VALUES ('99999999-0000-4000-8000-000000000001', '00000010-0000-4000-8000-000000000001', 1500);
INSERT INTO order_items (id, order_id, offer_id, product_name, product_type, platform_name,
                         region_name, seller_name, unit_price_minor, quantity, line_total_minor)
VALUES ('99999999-0000-4000-8000-000000000002', '99999999-0000-4000-8000-000000000001',
        '00000008-0000-4000-8000-000000000001', 'Neon Harbor Standard', 'GAME',
        'Steam', 'Global', 'Aurora Keys', 1500, 1, 1500);
INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
VALUES ('99999999-0000-4000-8000-000000000002', '00000009-0000-4000-8000-000000000001',
        '00000008-0000-4000-8000-000000000001');
INSERT INTO payments (order_id, amount_minor)
VALUES ('99999999-0000-4000-8000-000000000001', 1500);

\ir ../audit.sql
COMMIT;
