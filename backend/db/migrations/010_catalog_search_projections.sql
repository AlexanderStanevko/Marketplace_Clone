-- +goose Up
CREATE VIEW public.catalog_product_facts AS
SELECT p.id, p.slug, p.name, p.created_at,
       item.id AS catalog_item_id, item.slug AS catalog_item_slug, item.product_type,
       cover.image_url, cover.alt_text,
       platform.code AS platform_code, platform.name AS platform_name,
       region.code AS region_code, region.name AS region_name,
       p.reference_price_minor, p.reference_currency
FROM products p
JOIN catalog_visible_products visible ON visible.id = p.id
JOIN catalog_items item ON item.id = p.catalog_item_id
JOIN catalog_item_images cover ON cover.catalog_item_id = item.id AND cover.image_type = 'COVER'
JOIN platforms platform ON platform.id = p.platform_id
JOIN regions region ON region.id = p.region_id;

CREATE VIEW public.catalog_visible_item_genres AS
SELECT link.catalog_item_id, genre.code, genre.name
FROM catalog_item_genres link
JOIN catalog_visible_items item ON item.id = link.catalog_item_id
JOIN genres genre ON genre.id = link.genre_id;

-- A bounded catalog read supplies candidate IDs. The runtime sees only public
-- minimum prices and has no access to the underlying stock source.
-- +goose StatementBegin
CREATE FUNCTION public.catalog_current_prices(product_ids uuid[])
RETURNS TABLE(product_id uuid, amount bigint, currency text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    WITH prices AS MATERIALIZED (
        SELECT offer.product_id, min(offer.price_minor)::bigint AS amount, offer.currency_code::text AS currency
        FROM public.marketplace_active_offers offer
        WHERE offer.product_id = ANY(product_ids)
          AND EXISTS (SELECT FROM public.marketplace_available_keys key WHERE key.offer_id = offer.offer_id)
        GROUP BY offer.product_id, offer.currency_code
    ), visible AS MATERIALIZED (
        SELECT product.id FROM public.catalog_visible_products product WHERE product.id = ANY(product_ids)
    )
    SELECT prices.product_id, prices.amount, prices.currency
    FROM prices JOIN visible ON visible.id = prices.product_id
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.catalog_current_prices(uuid[]) FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.catalog_current_prices(uuid[]);
DROP VIEW public.catalog_product_facts;
DROP VIEW public.catalog_visible_item_genres;
