\set ON_ERROR_STOP on
SELECT foundation_seed.assert_seed();
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;
SET LOCAL search_path = pg_catalog, public;
-- Synthetic commercial data and completed history. Every statement is insert-only.
INSERT INTO sellers (id, name, positive_feedback_count, total_feedback_count, status, created_at, updated_at)
VALUES
    ('00000007-0000-4000-8000-000000000001', 'Aurora Keys', 97, 100, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000007-0000-4000-8000-000000000002', 'Relay Digital', 54, 60, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000007-0000-4000-8000-000000000003', 'Retired Ledger', 6, 10, 'INACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000007-0000-4000-8000-000000000004', 'North Dock', 25, 27, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000007-0000-4000-8000-000000000005', 'Quiet Terminal', 0, 0, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO offers (id, product_id, seller_id, price_minor, status, created_at, updated_at)
VALUES
    ('00000008-0000-4000-8000-000000000001', '00000005-0000-4000-8000-000000000001', '00000007-0000-4000-8000-000000000001', 1500, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '13 days', current_setting('marketplace.seed_clock')::timestamptz - interval '13 days'),
    ('00000008-0000-4000-8000-000000000002', '00000005-0000-4000-8000-000000000001', '00000007-0000-4000-8000-000000000002', 1900, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days'),
    ('00000008-0000-4000-8000-000000000003', '00000005-0000-4000-8000-000000000001', '00000007-0000-4000-8000-000000000003', 100, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days'),
    ('00000008-0000-4000-8000-000000000004', '00000005-0000-4000-8000-000000000001', '00000007-0000-4000-8000-000000000004', 200, 'INACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days'),
    ('00000008-0000-4000-8000-000000000005', '00000005-0000-4000-8000-000000000001', '00000007-0000-4000-8000-000000000005', 500, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days'),
    ('00000008-0000-4000-8000-000000000006', '00000005-0000-4000-8000-000000000002', '00000007-0000-4000-8000-000000000001', 2100, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days'),
    ('00000008-0000-4000-8000-000000000007', '00000005-0000-4000-8000-000000000003', '00000007-0000-4000-8000-000000000001', 700, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '7 days', current_setting('marketplace.seed_clock')::timestamptz - interval '7 days'),
    ('00000008-0000-4000-8000-000000000008', '00000005-0000-4000-8000-000000000004', '00000007-0000-4000-8000-000000000002', 1900, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '45 days', current_setting('marketplace.seed_clock')::timestamptz - interval '45 days'),
    ('00000008-0000-4000-8000-000000000009', '00000005-0000-4000-8000-000000000005', '00000007-0000-4000-8000-000000000002', 2300, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days'),
    ('00000008-0000-4000-8000-000000000010', '00000005-0000-4000-8000-000000000006', '00000007-0000-4000-8000-000000000001', 900, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days'),
    ('00000008-0000-4000-8000-000000000011', '00000005-0000-4000-8000-000000000008', '00000007-0000-4000-8000-000000000001', 550, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '3 days', current_setting('marketplace.seed_clock')::timestamptz - interval '3 days'),
    ('00000008-0000-4000-8000-000000000012', '00000005-0000-4000-8000-000000000009', '00000007-0000-4000-8000-000000000001', 550, 'ACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO digital_keys (id, offer_id, key_value, status, created_at, updated_at, sold_at)
VALUES
    ('00000009-0000-4000-8000-000000000001', '00000008-0000-4000-8000-000000000001', 'DEMO-NOT-REDEEMABLE-001', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', NULL),
    ('00000009-0000-4000-8000-000000000002', '00000008-0000-4000-8000-000000000001', 'DEMO-NOT-REDEEMABLE-002', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', NULL),
    ('00000009-0000-4000-8000-000000000003', '00000008-0000-4000-8000-000000000001', 'DEMO-NOT-REDEEMABLE-003', 'SOLD', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000009-0000-4000-8000-000000000004', '00000008-0000-4000-8000-000000000001', 'DEMO-NOT-REDEEMABLE-004', 'SOLD', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000009-0000-4000-8000-000000000005', '00000008-0000-4000-8000-000000000001', 'DEMO-NOT-REDEEMABLE-005', 'INVALID', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', NULL),
    ('00000009-0000-4000-8000-000000000006', '00000008-0000-4000-8000-000000000002', 'DEMO-NOT-REDEEMABLE-006', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', NULL),
    ('00000009-0000-4000-8000-000000000007', '00000008-0000-4000-8000-000000000003', 'DEMO-NOT-REDEEMABLE-007', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', NULL),
    ('00000009-0000-4000-8000-000000000008', '00000008-0000-4000-8000-000000000004', 'DEMO-NOT-REDEEMABLE-008', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', current_setting('marketplace.seed_clock')::timestamptz - interval '11 days', NULL),
    ('00000009-0000-4000-8000-000000000009', '00000008-0000-4000-8000-000000000006', 'DEMO-NOT-REDEEMABLE-009', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '10 days', current_setting('marketplace.seed_clock')::timestamptz - interval '10 days', NULL),
    ('00000009-0000-4000-8000-000000000010', '00000008-0000-4000-8000-000000000007', 'DEMO-NOT-REDEEMABLE-010', 'SOLD', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000009-0000-4000-8000-000000000011', '00000008-0000-4000-8000-000000000007', 'DEMO-NOT-REDEEMABLE-011', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days', NULL),
    ('00000009-0000-4000-8000-000000000012', '00000008-0000-4000-8000-000000000008', 'DEMO-NOT-REDEEMABLE-012', 'SOLD', current_setting('marketplace.seed_clock')::timestamptz - interval '44 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000009-0000-4000-8000-000000000013', '00000008-0000-4000-8000-000000000008', 'DEMO-NOT-REDEEMABLE-013', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '44 days', current_setting('marketplace.seed_clock')::timestamptz - interval '44 days', NULL),
    ('00000009-0000-4000-8000-000000000014', '00000008-0000-4000-8000-000000000009', 'DEMO-NOT-REDEEMABLE-014', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days', NULL),
    ('00000009-0000-4000-8000-000000000015', '00000008-0000-4000-8000-000000000010', 'DEMO-NOT-REDEEMABLE-015', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', NULL),
    ('00000009-0000-4000-8000-000000000016', '00000008-0000-4000-8000-000000000011', 'DEMO-NOT-REDEEMABLE-016', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days', NULL),
    ('00000009-0000-4000-8000-000000000017', '00000008-0000-4000-8000-000000000012', 'DEMO-NOT-REDEEMABLE-017', 'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz - interval '1 days', current_setting('marketplace.seed_clock')::timestamptz - interval '1 days', NULL)
ON CONFLICT (id) DO NOTHING;

-- The fictional account is disabled, with an Argon2id digest of a discarded random input.
INSERT INTO users (id, email, password_hash, display_name, status, created_at, updated_at)
VALUES
    ('00000010-0000-4000-8000-000000000001', 'fixture-buyer@example.invalid', '$argon2id$v=19$m=19456,t=2,p=1$1zy7fBJZGNwo6g3+jPD3NA$HZO4FQHGqP2Dh6kKS0hltNw27Q6nCuifGm73+hObgdU', 'Fixture Buyer', 'INACTIVE', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days')
ON CONFLICT (id) DO NOTHING;

-- Avoid consuming an identity sequence number on an ordinary fixture replay.
INSERT INTO orders (id, user_id, total_minor, created_at)
SELECT fixture.id, fixture.user_id, fixture.total_minor, fixture.created_at
FROM (VALUES
    ('00000011-0000-4000-8000-000000000001'::uuid, '00000010-0000-4000-8000-000000000001'::uuid, 3700, current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000011-0000-4000-8000-000000000002'::uuid, '00000010-0000-4000-8000-000000000001'::uuid, 1900, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days')
) AS fixture(id, user_id, total_minor, created_at)
WHERE NOT EXISTS (SELECT 1 FROM orders existing WHERE existing.id = fixture.id)
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_items (id, order_id, offer_id, product_name, product_type, platform_name, region_name,
                         seller_name, unit_price_minor, quantity, line_total_minor)
VALUES
    ('00000012-0000-4000-8000-000000000001', '00000011-0000-4000-8000-000000000001', '00000008-0000-4000-8000-000000000001', 'Neon Harbor Standard', 'GAME', 'Steam', 'Global', 'Aurora Keys', 1500, 2, 3000),
    ('00000012-0000-4000-8000-000000000002', '00000011-0000-4000-8000-000000000001', '00000008-0000-4000-8000-000000000007', 'Neon Harbor Expansion Standard', 'DLC', 'Steam', 'Global', 'Aurora Keys', 700, 1, 700),
    ('00000012-0000-4000-8000-000000000003', '00000011-0000-4000-8000-000000000002', '00000008-0000-4000-8000-000000000008', 'Orbit Store Credit EUR 20', 'GIFT_CARD', 'Universal', 'Europe', 'Relay Digital', 1900, 1, 1900)
ON CONFLICT (id) DO NOTHING;

INSERT INTO payments (id, order_id, amount_minor, created_at)
VALUES
    ('00000013-0000-4000-8000-000000000001', '00000011-0000-4000-8000-000000000001', 3700, current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000013-0000-4000-8000-000000000002', '00000011-0000-4000-8000-000000000002', 1900, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO order_item_keys (order_item_id, digital_key_id, offer_id)
VALUES
    ('00000012-0000-4000-8000-000000000001', '00000009-0000-4000-8000-000000000003', '00000008-0000-4000-8000-000000000001'),
    ('00000012-0000-4000-8000-000000000001', '00000009-0000-4000-8000-000000000004', '00000008-0000-4000-8000-000000000001'),
    ('00000012-0000-4000-8000-000000000002', '00000009-0000-4000-8000-000000000010', '00000008-0000-4000-8000-000000000007'),
    ('00000012-0000-4000-8000-000000000003', '00000009-0000-4000-8000-000000000012', '00000008-0000-4000-8000-000000000008')
ON CONFLICT (order_item_id, digital_key_id) DO NOTHING;

-- Additional offers and synthetic stock. Existing purchases and SOLD keys are preserved.
INSERT INTO offers (id, product_id, seller_id, price_minor, status, created_at, updated_at)
SELECT fixture.id::uuid, fixture.product::uuid, '00000007-0000-4000-8000-000000000001', fixture.minor, 'ACTIVE',
       current_setting('marketplace.seed_clock')::timestamptz - interval '19 days',
       current_setting('marketplace.seed_clock')::timestamptz - interval '19 days'
FROM (VALUES
    ('00000008-0000-4000-8000-000000000101', '00000005-0000-4000-8000-000000000101', 1125),
    ('00000008-0000-4000-8000-000000000102', '00000005-0000-4000-8000-000000000102', 1200),
    ('00000008-0000-4000-8000-000000000103', '00000005-0000-4000-8000-000000000103', 1275),
    ('00000008-0000-4000-8000-000000000104', '00000005-0000-4000-8000-000000000104', 1350),
    ('00000008-0000-4000-8000-000000000105', '00000005-0000-4000-8000-000000000105', 1425),
    ('00000008-0000-4000-8000-000000000106', '00000005-0000-4000-8000-000000000106', 1500),
    ('00000008-0000-4000-8000-000000000107', '00000005-0000-4000-8000-000000000107', 1575),
    ('00000008-0000-4000-8000-000000000108', '00000005-0000-4000-8000-000000000108', 1000),
    ('00000008-0000-4000-8000-000000000109', '00000005-0000-4000-8000-000000000109', 5000),
    ('00000008-0000-4000-8000-000000000110', '00000005-0000-4000-8000-000000000110', 1800),
    ('00000008-0000-4000-8000-000000000111', '00000005-0000-4000-8000-000000000111', 1875),
    ('00000008-0000-4000-8000-000000000112', '00000005-0000-4000-8000-000000000112', 1950)
) AS fixture(id, product, minor)
ON CONFLICT (id) DO NOTHING;

INSERT INTO digital_keys (id, offer_id, key_value, status, created_at, updated_at)
SELECT fixture.id::uuid, fixture.offer::uuid, fixture.synthetic_key, 'AVAILABLE',
       current_setting('marketplace.seed_clock')::timestamptz - interval '18 days',
       current_setting('marketplace.seed_clock')::timestamptz - interval '18 days'
FROM (VALUES
    ('00000009-0000-4000-8000-000000000101', '00000008-0000-4000-8000-000000000101', 'DEMO-NOT-REDEEMABLE-101'),
    ('00000009-0000-4000-8000-000000000102', '00000008-0000-4000-8000-000000000102', 'DEMO-NOT-REDEEMABLE-102'),
    ('00000009-0000-4000-8000-000000000103', '00000008-0000-4000-8000-000000000103', 'DEMO-NOT-REDEEMABLE-103'),
    ('00000009-0000-4000-8000-000000000104', '00000008-0000-4000-8000-000000000104', 'DEMO-NOT-REDEEMABLE-104'),
    ('00000009-0000-4000-8000-000000000105', '00000008-0000-4000-8000-000000000105', 'DEMO-NOT-REDEEMABLE-105'),
    ('00000009-0000-4000-8000-000000000106', '00000008-0000-4000-8000-000000000106', 'DEMO-NOT-REDEEMABLE-106'),
    ('00000009-0000-4000-8000-000000000107', '00000008-0000-4000-8000-000000000107', 'DEMO-NOT-REDEEMABLE-107'),
    ('00000009-0000-4000-8000-000000000108', '00000008-0000-4000-8000-000000000108', 'DEMO-NOT-REDEEMABLE-108'),
    ('00000009-0000-4000-8000-000000000109', '00000008-0000-4000-8000-000000000109', 'DEMO-NOT-REDEEMABLE-109'),
    ('00000009-0000-4000-8000-000000000110', '00000008-0000-4000-8000-000000000110', 'DEMO-NOT-REDEEMABLE-110'),
    ('00000009-0000-4000-8000-000000000111', '00000008-0000-4000-8000-000000000111', 'DEMO-NOT-REDEEMABLE-111'),
    ('00000009-0000-4000-8000-000000000112', '00000008-0000-4000-8000-000000000112', 'DEMO-NOT-REDEEMABLE-112')
) AS fixture(id, offer, synthetic_key)
ON CONFLICT (id) DO NOTHING;
