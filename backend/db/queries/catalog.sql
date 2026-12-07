-- name: GetPublishedCatalogItemBySlug :one
SELECT item.id, item.product_type, item.name, item.slug, item.description, image.image_url
FROM catalog_visible_items visible
JOIN catalog_items item ON item.id = visible.id
JOIN catalog_item_images image ON image.catalog_item_id = item.id AND image.image_type = 'COVER'
WHERE item.slug = sqlc.arg(slug);

-- name: GetPublishedProductBySlug :one
SELECT p.id, p.catalog_item_id, p.name, p.slug, p.sku, p.reference_price_minor,
       p.reference_currency, p.created_at, ci.product_type,
       pl.id AS platform_id, pl.code AS platform_code, pl.name AS platform_name,
       rg.id AS region_id, rg.code AS region_code, rg.name AS region_name
FROM products p
JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
JOIN catalog_items ci ON ci.id = p.catalog_item_id
JOIN platforms pl ON pl.id = p.platform_id
JOIN regions rg ON rg.id = p.region_id
WHERE p.slug = sqlc.arg(slug);

-- name: ListPublishedProductsByCatalogItem :many
SELECT p.id, p.name, p.slug, p.sku, pl.code AS platform_code, rg.code AS region_code
FROM products p
JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
JOIN platforms pl ON pl.id = p.platform_id
JOIN regions rg ON rg.id = p.region_id
WHERE p.catalog_item_id = sqlc.arg(catalog_item_id)
ORDER BY p.created_at DESC, p.id DESC
LIMIT sqlc.arg(row_limit);
