\set ON_ERROR_STOP on
SELECT foundation_verify.assert_disposable();
-- Run only against the seeded disposable database. Purchase rows are rolled back.
BEGIN;

UPDATE digital_keys
SET status = 'SOLD', sold_at = now(), updated_at = now()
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

CREATE TEMP VIEW task003_replay_state AS
SELECT purchase.order_number, purchase.total_minor, item.quantity, payment.id AS payment_id, payment.amount_minor,
       key.id AS key_id, key.status, key.sold_at, key.updated_at
FROM orders purchase
JOIN order_items item ON item.order_id = purchase.id
JOIN payments payment ON payment.order_id = purchase.id
JOIN order_item_keys assignment ON assignment.order_item_id = item.id
JOIN digital_keys key ON key.id = assignment.digital_key_id
WHERE purchase.id = '99999999-0000-4000-8000-000000000001';

CREATE TEMP TABLE task003_expected_purchase AS TABLE task003_replay_state;
CREATE TEMP TABLE task003_expected_counts (relation text, rows bigint);

DO $check$
DECLARE fixture_table name;
BEGIN
    FOR fixture_table IN
        SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'goose_db_version'
    LOOP
        EXECUTE format('INSERT INTO task003_expected_counts SELECT %L, count(*) FROM public.%I',
                       fixture_table, fixture_table);
    END LOOP;
END
$check$;

\ir ../seeds/fixture.sql
\ir ../audit.sql

DO $check$
DECLARE fixture record;
DECLARE actual_count bigint;
BEGIN
    IF (SELECT count(*) FROM task003_replay_state) <> 1
       OR EXISTS (SELECT * FROM task003_expected_purchase EXCEPT SELECT * FROM task003_replay_state) THEN
        RAISE EXCEPTION 'seed replay changed a completed purchase';
    END IF;
    FOR fixture IN SELECT relation, rows FROM task003_expected_counts LOOP
        EXECUTE format('SELECT count(*) FROM public.%I', fixture.relation) INTO actual_count;
        IF fixture.rows <> actual_count THEN
            RAISE EXCEPTION 'seed replay changed the count of %', fixture.relation;
        END IF;
    END LOOP;
END
$check$;

ROLLBACK;
