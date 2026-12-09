-- +goose Up
-- A published product's completed sales remain relevant after its last key sells.
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.marketplace_completed_units_at(as_of timestamptz)
RETURNS TABLE(product_id uuid, sold_units bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog SET timezone = 'UTC'
AS $$
    SELECT offer.product_id, sum(line.quantity) AS sold_units
    FROM public.orders purchase
    JOIN public.order_items line ON line.order_id = purchase.id
    JOIN public.offers offer ON offer.id = line.offer_id
    WHERE purchase.status = 'COMPLETED'
      AND purchase.created_at >= as_of - interval '30 days' AND purchase.created_at < as_of
      AND EXISTS (
          SELECT 1 FROM public.catalog_visible_products visible WHERE visible.id = offer.product_id
      )
    GROUP BY offer.product_id
$$;
-- +goose StatementEnd

-- +goose Down
SELECT foundation_verify.assert_disposable();

-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.marketplace_completed_units_at(as_of timestamptz)
RETURNS TABLE(product_id uuid, sold_units bigint)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = pg_catalog SET timezone = 'UTC'
AS $$
    WITH sales AS MATERIALIZED (
        SELECT offer.product_id, sum(line.quantity) AS sold_units
        FROM public.orders purchase
        JOIN public.order_items line ON line.order_id = purchase.id
        JOIN public.offers offer ON offer.id = line.offer_id
        WHERE purchase.status = 'COMPLETED'
          AND purchase.created_at >= as_of - interval '30 days' AND purchase.created_at < as_of
        GROUP BY offer.product_id
    )
    SELECT sales.product_id, sales.sold_units
    FROM sales
    WHERE EXISTS (
        SELECT 1 FROM public.marketplace_offer_availability offer
        WHERE offer.product_id = sales.product_id AND offer.available_quantity > 0
    )
$$;
-- +goose StatementEnd
