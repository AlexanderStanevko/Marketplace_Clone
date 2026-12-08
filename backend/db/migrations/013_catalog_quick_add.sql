-- +goose Up
-- Each eligible product has a single winner. An ID breaks equal-price ties.
CREATE VIEW public.marketplace_lowest_offers AS
SELECT DISTINCT ON (offer.product_id) offer.product_id, offer.offer_id,
       offer.price_minor, offer.currency_code
FROM public.marketplace_active_offers offer
WHERE EXISTS (SELECT FROM public.marketplace_available_keys key WHERE key.offer_id = offer.offer_id)
ORDER BY offer.product_id, offer.price_minor, offer.offer_id;

CREATE VIEW public.catalog_priced_summaries AS
WITH prices AS MATERIALIZED (SELECT * FROM public.marketplace_lowest_offers)
SELECT facts.id, facts.slug, facts.name, facts.created_at,
       facts.catalog_item_id, facts.catalog_item_slug, facts.product_type,
       facts.image_url, facts.alt_text, facts.platform_code, facts.platform_name,
       facts.region_code, facts.region_name, price.price_minor, price.currency_code,
       CASE WHEN facts.reference_price_minor > price.price_minor
                  AND facts.reference_currency = price.currency_code
            THEN facts.reference_price_minor END AS reference_minor,
       price.offer_id AS lowest_priced_offer_id
FROM public.catalog_product_facts facts
LEFT JOIN prices price ON price.product_id = facts.id;

-- +goose StatementBegin
CREATE FUNCTION public.catalog_current_offers(product_ids uuid[])
RETURNS TABLE(product_id uuid, amount bigint, currency text, offer_id uuid)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    WITH visible AS MATERIALIZED (
        SELECT product.id FROM public.catalog_visible_products product WHERE product.id = ANY(product_ids)
    )
    SELECT price.product_id, price.price_minor, price.currency_code::text, price.offer_id
    FROM public.marketplace_lowest_offers price JOIN visible ON visible.id = price.product_id
    WHERE price.product_id = ANY(product_ids)
$$;

CREATE OR REPLACE FUNCTION public.catalog_current_prices(product_ids uuid[])
RETURNS TABLE(product_id uuid, amount bigint, currency text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    SELECT price.product_id, price.amount, price.currency
    FROM public.catalog_current_offers(product_ids) price
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.catalog_current_offers(uuid[]) FROM PUBLIC;

CREATE OR REPLACE VIEW public.catalog_product_summaries AS
SELECT id, slug, name, created_at, catalog_item_id, catalog_item_slug, product_type,
       image_url, alt_text, platform_code, platform_name, region_code, region_name,
       price_minor, currency_code, reference_minor
FROM public.catalog_priced_summaries;

-- +goose Down
SELECT foundation_verify.assert_disposable();

CREATE OR REPLACE VIEW public.catalog_product_summaries AS
WITH prices AS MATERIALIZED (
    SELECT offer.product_id, min(offer.price_minor)::bigint AS price_minor, offer.currency_code
    FROM public.marketplace_active_offers offer
    WHERE EXISTS (SELECT FROM public.marketplace_available_keys key WHERE key.offer_id = offer.offer_id)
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
FROM public.products p
JOIN public.catalog_visible_products visible ON visible.id = p.id
JOIN public.catalog_items item ON item.id = p.catalog_item_id
JOIN public.catalog_item_images cover ON cover.catalog_item_id = item.id AND cover.image_type = 'COVER'
JOIN public.platforms platform ON platform.id = p.platform_id
JOIN public.regions region ON region.id = p.region_id
LEFT JOIN prices price ON price.product_id = p.id;

-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.catalog_current_prices(product_ids uuid[])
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
DROP FUNCTION public.catalog_current_offers(uuid[]);
DROP VIEW public.catalog_priced_summaries;
DROP VIEW public.marketplace_lowest_offers;
