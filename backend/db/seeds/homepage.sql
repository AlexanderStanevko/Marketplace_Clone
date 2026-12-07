\set ON_ERROR_STOP on
SELECT foundation_seed.assert_seed();
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;
SET LOCAL search_path = pg_catalog, public;
INSERT INTO homepage_sections (id, code, section_type, title_key, sort_order, items_limit, is_active, created_at, updated_at)
VALUES
    ('00000014-0000-4000-8000-000000000001', 'hero', 'HERO_BANNERS', NULL, 10, 4, true, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000014-0000-4000-8000-000000000002', 'best-sellers', 'BEST_SELLERS', 'homepage.bestSellers', 20, 12, true, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000014-0000-4000-8000-000000000003', 'deals', 'DEALS', 'homepage.deals', 30, 12, true, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000014-0000-4000-8000-000000000004', 'new-arrivals', 'NEW_ARRIVALS', 'homepage.newArrivals', 40, 12, true, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days')
ON CONFLICT (id) DO NOTHING;

INSERT INTO banners (id, section_id, title, description, image_url, target_path, sort_order, is_active,
                     starts_at, ends_at, created_at, updated_at)
VALUES
    ('00000015-0000-4000-8000-000000000001', '00000014-0000-4000-8000-000000000001', 'Discover Neon Harbor', 'Explore the fictional Neon Harbor collection.', '/images/neon-harbor.webp', '/products', 10, true, current_setting('marketplace.seed_clock')::timestamptz - interval '10 days', NULL, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000015-0000-4000-8000-000000000002', '00000014-0000-4000-8000-000000000001', 'Archived preview', 'An inactive example banner.', '/images/demo-placeholder.png', '/', 20, false, current_setting('marketplace.seed_clock')::timestamptz - interval '20 days', NULL, current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days'),
    ('00000015-0000-4000-8000-000000000003', '00000014-0000-4000-8000-000000000001', 'Upcoming preview', 'A scheduled example banner.', '/images/demo-placeholder.png', '/', 30, true, current_setting('marketplace.seed_clock')::timestamptz + interval '14 days', current_setting('marketplace.seed_clock')::timestamptz + interval '21 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days', current_setting('marketplace.seed_clock')::timestamptz - interval '35 days')
ON CONFLICT (id) DO NOTHING;
