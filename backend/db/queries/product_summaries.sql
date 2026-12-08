-- name: ListProductSummaries :many
WITH page AS MATERIALIZED (
    SELECT p.id, p.created_at
    FROM products p
    JOIN LATERAL (SELECT id FROM catalog_visible_products WHERE id = p.id OFFSET 0) visible ON true
    ORDER BY p.created_at DESC, p.id DESC
    LIMIT sqlc.arg(page_limit)::integer OFFSET sqlc.arg(page_offset)::integer
)
SELECT sqlc.embed(summary),
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = summary.lowest_priced_offer_id), 0)::bigint AS available_quantity
FROM page
JOIN catalog_priced_summaries summary ON summary.id = page.id
ORDER BY page.created_at DESC, page.id DESC;

-- name: ListBestSellingSummaries :many
SELECT sqlc.embed(summary),
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = summary.lowest_priced_offer_id), 0)::bigint AS available_quantity
FROM marketplace_completed_units() AS sales(product_id, sold_units)
JOIN catalog_priced_summaries summary ON summary.id = sales.product_id
WHERE summary.price_minor IS NOT NULL
ORDER BY sales.sold_units DESC, summary.id
LIMIT sqlc.arg(item_limit)::integer;

-- name: ListDealSummaries :many
SELECT sqlc.embed(summary),
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = summary.lowest_priced_offer_id), 0)::bigint AS available_quantity
FROM catalog_priced_summaries summary
WHERE (summary.reference_minor - summary.price_minor) * sqlc.arg(percent_scale)::integer
    >= summary.reference_minor * sqlc.arg(minimum_discount)::integer
ORDER BY (summary.reference_minor - summary.price_minor)::numeric(40, 24) / summary.reference_minor DESC, summary.id
LIMIT sqlc.arg(item_limit)::integer;

-- name: ListNewArrivalSummaries :many
SELECT sqlc.embed(summary),
       coalesce((SELECT available_quantity FROM marketplace_offer_availability
                 WHERE offer_id = summary.lowest_priced_offer_id), 0)::bigint AS available_quantity
FROM catalog_priced_summaries summary
WHERE summary.price_minor IS NOT NULL
ORDER BY summary.created_at DESC, summary.id DESC
LIMIT sqlc.arg(item_limit)::integer;
