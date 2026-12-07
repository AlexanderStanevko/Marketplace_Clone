\set ON_ERROR_STOP on
SELECT foundation_seed.assert_seed();
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;
SET LOCAL search_path = pg_catalog, public;
-- Reference records and catalog variants. Fixture UUIDs are reserved for these rows.
INSERT INTO platforms (id, code, name, is_active)
VALUES
    ('00000001-0000-4000-8000-000000000001', 'steam', 'Steam', true),
    ('00000001-0000-4000-8000-000000000002', 'console', 'Console', true),
    ('00000001-0000-4000-8000-000000000003', 'universal', 'Universal', true),
    ('00000001-0000-4000-8000-000000000004', 'legacy', 'Legacy', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO regions (id, code, name, is_active)
VALUES
    ('00000002-0000-4000-8000-000000000001', 'global', 'Global', true),
    ('00000002-0000-4000-8000-000000000002', 'europe', 'Europe', true),
    ('00000002-0000-4000-8000-000000000003', 'north-america', 'North America', true),
    ('00000002-0000-4000-8000-000000000004', 'restricted', 'Restricted', false)
ON CONFLICT (id) DO NOTHING;

INSERT INTO genres (id, code, name)
VALUES
    ('00000003-0000-4000-8000-000000000001', 'action', 'Action'),
    ('00000003-0000-4000-8000-000000000002', 'adventure', 'Adventure'),
    ('00000003-0000-4000-8000-000000000003', 'strategy', 'Strategy')
ON CONFLICT (id) DO NOTHING;

INSERT INTO catalog_items (id, product_type, name, slug, description, status, created_at, updated_at)
VALUES
    ('00000004-0000-4000-8000-000000000001', 'GAME', 'Neon Harbor', 'neon-harbor', 'A fictional adventure along a luminous coast.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000002', 'DLC', 'Neon Harbor Expansion', 'neon-harbor-expansion', 'An additional chapter in the same fictional world.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000003', 'GIFT_CARD', 'Orbit Store Credit', 'orbit-store-credit', 'Fictional store credit in regional denominations.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000004', 'SUBSCRIPTION', 'Cloud Atlas Pass', 'cloud-atlas-pass', 'A fictional annual digital subscription.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000005', 'SOFTWARE', 'Canvas Workshop', 'canvas-workshop', 'A fictional graphics application.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000006', 'GAME', 'Quiet Signal', 'quiet-signal', 'A fictional strategy game for the catalog.', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days'),
    ('00000004-0000-4000-8000-000000000007', 'SOFTWARE', 'Foundry Notes', 'foundry-notes', 'An unpublished fictional catalog entry.', 'DRAFT', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days', current_setting('marketplace.seed_clock')::timestamptz - interval '60 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO products (id, catalog_item_id, platform_id, region_id, name, slug, sku,
                      reference_price_minor, reference_currency, status, created_at, updated_at)
VALUES
    ('00000005-0000-4000-8000-000000000001', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000001', 'Neon Harbor Standard', 'neon-harbor-steam-global', 'neon_steam_global', 2400, 'EUR', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '14 days', current_setting('marketplace.seed_clock')::timestamptz - interval '14 days'),
    ('00000005-0000-4000-8000-000000000002', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000002', 'Neon Harbor Deluxe', 'neon-harbor-console-europe', 'neon_console_europe', 3000, 'EUR', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days', current_setting('marketplace.seed_clock')::timestamptz - interval '12 days'),
    ('00000005-0000-4000-8000-000000000003', '00000004-0000-4000-8000-000000000002', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000001', 'Neon Harbor Expansion Standard', 'neon-harbor-expansion-steam-global', 'neon_dlc_steam_global', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '8 days', current_setting('marketplace.seed_clock')::timestamptz - interval '8 days'),
    ('00000005-0000-4000-8000-000000000004', '00000004-0000-4000-8000-000000000003', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000002', 'Orbit Store Credit EUR 20', 'orbit-credit-eur-20', 'orbit_eur_20', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '50 days', current_setting('marketplace.seed_clock')::timestamptz - interval '50 days'),
    ('00000005-0000-4000-8000-000000000005', '00000004-0000-4000-8000-000000000003', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000003', 'Orbit Store Credit USD 25', 'orbit-credit-usd-25', 'orbit_usd_25', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '7 days', current_setting('marketplace.seed_clock')::timestamptz - interval '7 days'),
    ('00000005-0000-4000-8000-000000000006', '00000004-0000-4000-8000-000000000004', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000001', 'Cloud Atlas Pass Annual', 'cloud-atlas-pass-annual', 'atlas_annual', 1200, 'EUR', 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days', current_setting('marketplace.seed_clock')::timestamptz - interval '6 days'),
    ('00000005-0000-4000-8000-000000000007', '00000004-0000-4000-8000-000000000005', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000001', 'Canvas Workshop', 'canvas-workshop-global', 'canvas_global', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days', current_setting('marketplace.seed_clock')::timestamptz - interval '5 days'),
    ('00000005-0000-4000-8000-000000000008', '00000004-0000-4000-8000-000000000006', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000004', 'Quiet Signal Restricted', 'quiet-signal-restricted', 'quiet_steam_restricted', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days', current_setting('marketplace.seed_clock')::timestamptz - interval '4 days'),
    ('00000005-0000-4000-8000-000000000009', '00000004-0000-4000-8000-000000000006', '00000001-0000-4000-8000-000000000004', '00000002-0000-4000-8000-000000000002', 'Quiet Signal Legacy', 'quiet-signal-legacy', 'quiet_legacy_europe', NULL, NULL, 'PUBLISHED', current_setting('marketplace.seed_clock')::timestamptz - interval '3 days', current_setting('marketplace.seed_clock')::timestamptz - interval '3 days'),
    ('00000005-0000-4000-8000-000000000010', '00000004-0000-4000-8000-000000000007', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000001', 'Foundry Notes Draft', 'foundry-notes-draft', 'foundry_draft', NULL, NULL, 'DRAFT', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days', current_setting('marketplace.seed_clock')::timestamptz - interval '2 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO game_details (catalog_item_id, developer, publisher, release_date)
VALUES
    ('00000004-0000-4000-8000-000000000001', 'Lumen Studio', 'Tidal Press', '2022-10-12'),
    ('00000004-0000-4000-8000-000000000006', 'Signal Foundry', 'Tidal Press', '2023-08-03')
ON CONFLICT (catalog_item_id) DO NOTHING;

INSERT INTO game_variants (product_id, edition)
VALUES
    ('00000005-0000-4000-8000-000000000001', 'Standard'),
    ('00000005-0000-4000-8000-000000000002', 'Deluxe'),
    ('00000005-0000-4000-8000-000000000003', 'Standard'),
    ('00000005-0000-4000-8000-000000000008', 'Standard'),
    ('00000005-0000-4000-8000-000000000009', 'Standard')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO gift_card_details (product_id, face_value_minor, currency_code)
VALUES
    ('00000005-0000-4000-8000-000000000004', 2000, 'EUR'),
    ('00000005-0000-4000-8000-000000000005', 2500, 'USD')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO subscription_details (product_id, duration_value, duration_unit)
VALUES
    ('00000005-0000-4000-8000-000000000006', 1, 'YEAR')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO catalog_item_genres (catalog_item_id, genre_id)
VALUES
    ('00000004-0000-4000-8000-000000000001', '00000003-0000-4000-8000-000000000001'),
    ('00000004-0000-4000-8000-000000000001', '00000003-0000-4000-8000-000000000002'),
    ('00000004-0000-4000-8000-000000000002', '00000003-0000-4000-8000-000000000002'),
    ('00000004-0000-4000-8000-000000000006', '00000003-0000-4000-8000-000000000003')
ON CONFLICT (catalog_item_id, genre_id) DO NOTHING;

INSERT INTO catalog_item_images (id, catalog_item_id, image_url, image_type)
VALUES
    ('00000006-0000-4000-8000-000000000001', '00000004-0000-4000-8000-000000000001', '/images/neon-harbor.webp', 'COVER'),
    ('00000006-0000-4000-8000-000000000002', '00000004-0000-4000-8000-000000000002', '/images/neon-harbor.webp', 'COVER'),
    ('00000006-0000-4000-8000-000000000003', '00000004-0000-4000-8000-000000000003', '/images/demo-placeholder.png', 'COVER'),
    ('00000006-0000-4000-8000-000000000004', '00000004-0000-4000-8000-000000000004', '/images/demo-placeholder.png', 'COVER'),
    ('00000006-0000-4000-8000-000000000005', '00000004-0000-4000-8000-000000000005', '/images/demo-placeholder.png', 'COVER'),
    ('00000006-0000-4000-8000-000000000006', '00000004-0000-4000-8000-000000000006', '/images/demo-placeholder.png', 'COVER')
ON CONFLICT (id) DO NOTHING;

-- Additional synthetic variants provide two catalog pages without new buyer activity.
INSERT INTO products (id, catalog_item_id, platform_id, region_id, name, slug, sku, created_at, updated_at, status)
SELECT fixture.id::uuid, fixture.item::uuid, fixture.platform::uuid, fixture.region::uuid, fixture.name,
       fixture.slug, replace(fixture.slug, '-', '_'),
       current_setting('marketplace.seed_clock')::timestamptz - interval '20 days',
       current_setting('marketplace.seed_clock')::timestamptz - interval '20 days', 'PUBLISHED'
FROM (VALUES
    ('00000005-0000-4000-8000-000000000101', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000002', 'Neon Harbor Standard', 'neon-harbor-steam-europe'),
    ('00000005-0000-4000-8000-000000000102', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000003', 'Neon Harbor Deluxe', 'neon-harbor-steam-north-america'),
    ('00000005-0000-4000-8000-000000000103', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000001', 'Neon Harbor Standard', 'neon-harbor-console-global'),
    ('00000005-0000-4000-8000-000000000104', '00000004-0000-4000-8000-000000000001', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000003', 'Neon Harbor Deluxe', 'neon-harbor-console-north-america'),
    ('00000005-0000-4000-8000-000000000105', '00000004-0000-4000-8000-000000000002', '00000001-0000-4000-8000-000000000001', '00000002-0000-4000-8000-000000000002', 'Neon Harbor Expansion Standard', 'neon-expansion-steam-europe'),
    ('00000005-0000-4000-8000-000000000106', '00000004-0000-4000-8000-000000000002', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000001', 'Neon Harbor Expansion Standard', 'neon-expansion-console-global'),
    ('00000005-0000-4000-8000-000000000107', '00000004-0000-4000-8000-000000000002', '00000001-0000-4000-8000-000000000002', '00000002-0000-4000-8000-000000000003', 'Neon Harbor Expansion Deluxe', 'neon-expansion-console-north-america'),
    ('00000005-0000-4000-8000-000000000108', '00000004-0000-4000-8000-000000000003', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000001', 'Orbit Store Credit EUR 10', 'orbit-eur-10-global'),
    ('00000005-0000-4000-8000-000000000109', '00000004-0000-4000-8000-000000000003', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000003', 'Orbit Store Credit USD 50', 'orbit-usd-50-north-america'),
    ('00000005-0000-4000-8000-000000000110', '00000004-0000-4000-8000-000000000004', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000002', 'Cloud Atlas Pass 3 Months', 'cloud-atlas-pass-three-months'),
    ('00000005-0000-4000-8000-000000000111', '00000004-0000-4000-8000-000000000004', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000003', 'Cloud Atlas Pass Monthly', 'cloud-atlas-pass-monthly'),
    ('00000005-0000-4000-8000-000000000112', '00000004-0000-4000-8000-000000000005', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000002', 'Canvas Workshop Europe', 'canvas-workshop-europe'),
    ('00000005-0000-4000-8000-000000000113', '00000004-0000-4000-8000-000000000005', '00000001-0000-4000-8000-000000000003', '00000002-0000-4000-8000-000000000003', 'Canvas Workshop North America', 'canvas-workshop-north-america')
) AS fixture(id, item, platform, region, name, slug)
ON CONFLICT (id) DO NOTHING;

INSERT INTO game_variants (product_id, edition) VALUES
    ('00000005-0000-4000-8000-000000000101', 'Standard'),
    ('00000005-0000-4000-8000-000000000102', 'Deluxe'),
    ('00000005-0000-4000-8000-000000000103', 'Standard'),
    ('00000005-0000-4000-8000-000000000104', 'Deluxe'),
    ('00000005-0000-4000-8000-000000000105', 'Standard'),
    ('00000005-0000-4000-8000-000000000106', 'Standard'),
    ('00000005-0000-4000-8000-000000000107', 'Deluxe')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO gift_card_details (product_id, face_value_minor, currency_code) VALUES
    ('00000005-0000-4000-8000-000000000108', 1000, 'EUR'),
    ('00000005-0000-4000-8000-000000000109', 5000, 'USD')
ON CONFLICT (product_id) DO NOTHING;

INSERT INTO subscription_details (product_id, duration_value, duration_unit) VALUES
    ('00000005-0000-4000-8000-000000000110', 3, 'MONTH'),
    ('00000005-0000-4000-8000-000000000111', 1, 'MONTH')
ON CONFLICT (product_id) DO NOTHING;
