-- +goose Up
WITH retired(path) AS (
    VALUES ('/images/demo-placeholder.png')
), cover_replacements(slug, path) AS (
    VALUES
        ('orbit-store-credit', '/images/orbit-store-credit.webp'),
        ('cloud-atlas-pass', '/images/cloud-atlas.webp'),
        ('canvas-workshop', '/images/canvas-workshop.webp'),
        ('quiet-signal', '/images/quiet-signal.webp')
), updated_covers AS (
    UPDATE catalog_item_images AS image
    SET image_url = cover_replacements.path
    FROM catalog_items AS item JOIN cover_replacements ON cover_replacements.slug = item.slug, retired
    WHERE image.catalog_item_id = item.id AND image.image_type = 'COVER' AND image.image_url = retired.path
), banner_replacements(id, path) AS (
    VALUES
        ('00000015-0000-4000-8000-000000000002'::uuid, '/images/neon-harbor.webp'),
        ('00000015-0000-4000-8000-000000000003'::uuid, '/images/cloud-atlas.webp')
)
UPDATE banners AS banner
SET image_url = banner_replacements.path
FROM banner_replacements, retired
WHERE banner.id = banner_replacements.id AND banner.image_url = retired.path;

WITH copy_replacements(slug, previous, replacement) AS (
    VALUES
        ('neon-harbor', 'A fictional adventure along a luminous coast.', 'Explore a coastal town after dark.'),
        ('neon-harbor-expansion', 'An additional chapter in the same fictional world.', 'An extra chapter for Neon Harbor.'),
        ('orbit-store-credit', 'Fictional store credit in regional denominations.', 'Store credit for the listed currency and region.'),
        ('cloud-atlas-pass', 'A fictional annual digital subscription.', 'Cloud Atlas access for the selected subscription period.'),
        ('canvas-workshop', 'A fictional graphics application.', 'Drawing and design software.'),
        ('quiet-signal', 'A fictional strategy game for the catalog.', 'A strategy game set around a remote listening station.'),
        ('foundry-notes', 'An unpublished fictional catalog entry.', 'Software for organizing notes.')
)
UPDATE catalog_items AS item
SET description = copy_replacements.replacement
FROM copy_replacements
WHERE item.slug = copy_replacements.slug AND item.description = copy_replacements.previous;

UPDATE banners
SET description = NULL
WHERE (id, description) IN (
    ('00000015-0000-4000-8000-000000000001'::uuid, 'Explore the fictional Neon Harbor collection.'),
    ('00000015-0000-4000-8000-000000000002'::uuid, 'An inactive example banner.'),
    ('00000015-0000-4000-8000-000000000003'::uuid, 'A scheduled example banner.')
);

-- +goose Down
-- Keep the revised artwork and copy when rolling back the database schema.
SELECT 1;
