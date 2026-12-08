-- name: ReadCart :one
SELECT id, version FROM carts WHERE user_id = sqlc.arg(buyer);

-- name: CreateCart :exec
INSERT INTO carts (user_id) VALUES (sqlc.arg(buyer)) ON CONFLICT (user_id) DO NOTHING;

-- name: LockCart :one
SELECT id, version FROM carts WHERE user_id = sqlc.arg(buyer) FOR UPDATE;

-- name: LockCartBuyer :one
SELECT cart_lock_buyer(sqlc.arg(buyer)::uuid)::boolean AS active;

-- name: LockCartOffers :exec
SELECT cart_lock_offers(sqlc.arg(offer_ids)::uuid[]);

-- name: ReadCartItems :many
SELECT offer_id, quantity, price_at_add_minor FROM cart_items WHERE cart_id = sqlc.arg(cart)
ORDER BY offer_id;

-- name: SetCartItems :exec
INSERT INTO cart_items (cart_id, offer_id, quantity, price_at_add_minor)
SELECT sqlc.arg(cart)::uuid, unnest(sqlc.arg(offer_ids)::uuid[]),
       unnest(sqlc.arg(quantities)::integer[]), unnest(sqlc.arg(prices)::bigint[])
ON CONFLICT (cart_id, offer_id) DO UPDATE SET quantity = excluded.quantity,
    updated_at = greatest(cart_items.updated_at, statement_timestamp());

-- name: RemoveCartItem :exec
DELETE FROM cart_items WHERE cart_id = sqlc.arg(cart) AND offer_id = sqlc.arg(offer_id);

-- name: ClearCartItems :exec
DELETE FROM cart_items WHERE cart_id = sqlc.arg(cart);

-- name: BumpCart :one
UPDATE carts SET version = version + 1, updated_at = greatest(updated_at, statement_timestamp())
WHERE id = sqlc.arg(cart) RETURNING version;

-- name: ReadCartOffers :many
SELECT offer.id AS offer_id,
       coalesce(facts.slug, '')::text AS slug, coalesce(facts.name, '')::text AS name,
       coalesce(facts.platform_name, '')::text AS platform, coalesce(facts.region_name, '')::text AS region,
       coalesce(facts.image_url, '')::text AS image_url,
       coalesce(CASE WHEN facts.id IS NOT NULL AND seller.status = 'ACTIVE' THEN seller.name END, '')::text AS seller,
       coalesce(CASE WHEN facts.id IS NOT NULL AND seller.status = 'ACTIVE' AND offer.status = 'ACTIVE'
                    THEN offer.price_minor END, 0)::bigint AS price,
       coalesce(stock.available_quantity, 0)::bigint AS stock,
       CASE WHEN facts.id IS NULL THEN 'PRODUCT_UNAVAILABLE'
            WHEN seller.status <> 'ACTIVE' THEN 'SELLER_UNAVAILABLE'
            WHEN offer.status <> 'ACTIVE' THEN 'OFFER_UNAVAILABLE'
            WHEN coalesce(stock.available_quantity, 0) = 0 THEN 'OUT_OF_STOCK'
            ELSE 'AVAILABLE' END::text AS reason
FROM offers offer
JOIN sellers seller ON seller.id = offer.seller_id
LEFT JOIN catalog_product_facts facts ON facts.id = offer.product_id
LEFT JOIN LATERAL (
    SELECT available_quantity FROM marketplace_offer_availability
    WHERE offer_id = offer.id OFFSET 0
) stock ON true
WHERE offer.id = ANY(sqlc.arg(offer_ids)::uuid[]);
