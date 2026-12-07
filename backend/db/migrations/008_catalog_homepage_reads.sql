-- +goose Up
-- Both point reads and batched summaries share the same activity and stock sources.
CREATE VIEW public.marketplace_active_offers AS
SELECT offer.id AS offer_id, offer.product_id, offer.seller_id, offer.price_minor, offer.currency_code,
       seller.name AS seller_name, seller.positive_feedback_count, seller.total_feedback_count
FROM offers offer
JOIN sellers seller ON seller.id = offer.seller_id
WHERE offer.status = 'ACTIVE' AND seller.status = 'ACTIVE';

CREATE VIEW public.marketplace_available_keys AS
SELECT id, offer_id FROM digital_keys WHERE status = 'AVAILABLE';

CREATE OR REPLACE VIEW public.marketplace_offer_availability AS
SELECT offer.offer_id, offer.product_id, offer.seller_id, offer.price_minor, offer.currency_code,
       offer.seller_name, offer.positive_feedback_count, offer.total_feedback_count,
       stock.quantity AS available_quantity
FROM marketplace_active_offers offer
JOIN LATERAL (
    SELECT id FROM catalog_visible_products WHERE id = offer.product_id OFFSET 0
) visible ON true
CROSS JOIN LATERAL (
    SELECT count(*) AS quantity FROM marketplace_available_keys key WHERE key.offer_id = offer.offer_id
) stock;

CREATE VIEW public.catalog_product_summaries AS
WITH prices AS MATERIALIZED (
    SELECT offer.product_id, min(offer.price_minor)::bigint AS price_minor, offer.currency_code
    FROM marketplace_active_offers offer
    WHERE EXISTS (SELECT FROM marketplace_available_keys key WHERE key.offer_id = offer.offer_id)
    GROUP BY offer.product_id, offer.currency_code
)
SELECT p.id, p.slug, p.name, p.created_at,
       item.id AS catalog_item_id, item.slug AS catalog_item_slug, item.product_type,
       cover.image_url, cover.alt_text,
       platform.code AS platform_code, platform.name AS platform_name,
       region.code AS region_code, region.name AS region_name,
       price.price_minor, price.currency_code,
       CASE WHEN p.reference_price_minor > price.price_minor
                  AND p.reference_currency = price.currency_code
            THEN p.reference_price_minor END AS reference_minor
FROM products p
JOIN catalog_visible_products visible ON visible.id = p.id
JOIN catalog_items item ON item.id = p.catalog_item_id
JOIN catalog_item_images cover ON cover.catalog_item_id = item.id AND cover.image_type = 'COVER'
JOIN platforms platform ON platform.id = p.platform_id
JOIN regions region ON region.id = p.region_id
LEFT JOIN prices price ON price.product_id = p.id;

-- The lookup exposes aggregate units, with no buyer or order identifiers.
-- +goose StatementBegin
CREATE FUNCTION public.marketplace_completed_units(window_start timestamptz, window_end timestamptz)
RETURNS TABLE(product_id uuid, sold_units bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    SELECT offer.product_id, sum(line.quantity)
    FROM public.orders purchase
    JOIN public.order_items line ON line.order_id = purchase.id
    JOIN public.offers offer ON offer.id = line.offer_id
    WHERE purchase.status = 'COMPLETED'
      AND purchase.created_at >= window_start AND purchase.created_at < window_end
    GROUP BY offer.product_id
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.marketplace_completed_units(timestamptz, timestamptz) FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.marketplace_completed_units(timestamptz, timestamptz);
DROP VIEW public.catalog_product_summaries;

CREATE OR REPLACE VIEW public.marketplace_offer_availability AS
SELECT o.id AS offer_id, o.product_id, o.seller_id, o.price_minor, o.currency_code,
       s.name AS seller_name, s.positive_feedback_count, s.total_feedback_count,
       count_available.quantity AS available_quantity
FROM offers o
JOIN LATERAL (
    SELECT id FROM catalog_visible_products WHERE id = o.product_id OFFSET 0
) p ON true
JOIN sellers s ON s.id = o.seller_id
CROSS JOIN LATERAL (
    SELECT count(*) AS quantity FROM digital_keys k WHERE k.offer_id = o.id AND k.status = 'AVAILABLE'
) count_available
WHERE o.status = 'ACTIVE' AND s.status = 'ACTIVE';

DROP VIEW public.marketplace_available_keys;
DROP VIEW public.marketplace_active_offers;
