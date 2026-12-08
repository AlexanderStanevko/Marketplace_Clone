-- name: GetProductDetails :one
SELECT sqlc.embed(facts), item.description,
       coalesce(price.amount, 0)::bigint AS price_minor, coalesce(price.currency, '')::text AS currency_code,
       price.offer_id::uuid AS lowest_priced_offer_id,
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = price.offer_id), 0)::bigint AS available_quantity,
       coalesce(game.developer, '')::text AS developer, coalesce(game.publisher, '')::text AS publisher,
       game.release_date, coalesce(edition.edition, '')::text AS edition,
       coalesce(gift.face_value_minor, 0)::bigint AS face_value_minor,
       coalesce(gift.currency_code, '')::text AS face_currency,
       coalesce(subscription.duration_value, 0)::integer AS duration,
       coalesce(subscription.duration_unit::text, '')::text AS duration_unit
FROM catalog_product_facts facts
JOIN catalog_items item ON item.id = facts.catalog_item_id
LEFT JOIN catalog_current_offers(ARRAY[facts.id]) AS price(product_id, amount, currency, offer_id) ON price.product_id = facts.id
LEFT JOIN game_details game ON game.catalog_item_id = item.id
LEFT JOIN game_variants edition ON edition.product_id = facts.id
LEFT JOIN gift_card_details gift ON gift.product_id = facts.id
LEFT JOIN subscription_details subscription ON subscription.product_id = facts.id
WHERE facts.id = (SELECT requested.id FROM products requested WHERE requested.slug = sqlc.arg(slug));

-- name: ListDetailVariants :many
SELECT p.id, p.slug, p.name, pl.code AS platform_code, pl.name AS platform_name,
       rg.code AS region_code, rg.name AS region_name, coalesce(edition.edition, '')::text AS edition,
       coalesce(gift.face_value_minor, 0)::bigint AS face_value_minor,
       coalesce(gift.currency_code, '')::text AS face_currency,
       coalesce(subscription.duration_value, 0)::integer AS duration,
       coalesce(subscription.duration_unit::text, '')::text AS duration_unit
FROM products p
JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
JOIN platforms pl ON pl.id = p.platform_id
JOIN regions rg ON rg.id = p.region_id
LEFT JOIN game_variants edition ON edition.product_id = p.id
LEFT JOIN gift_card_details gift ON gift.product_id = p.id
LEFT JOIN subscription_details subscription ON subscription.product_id = p.id
WHERE p.catalog_item_id = sqlc.arg(catalog_item_id) AND p.id <> sqlc.arg(product_id)
  AND p.slug <> sqlc.arg(reserved_slug)
ORDER BY p.created_at DESC, p.id DESC
LIMIT sqlc.arg(row_limit);

-- name: ListDetailGenres :many
SELECT code, name FROM catalog_visible_item_genres
WHERE catalog_item_id = sqlc.arg(catalog_item_id)
ORDER BY code LIMIT sqlc.arg(row_limit);

-- name: ListDetailArtwork :many
SELECT id, image_url, alt_text, image_type FROM catalog_item_images
WHERE catalog_item_id = sqlc.arg(catalog_item_id) AND image_type IN ('BANNER', 'SCREENSHOT')
ORDER BY sort_order, id LIMIT sqlc.arg(row_limit);
