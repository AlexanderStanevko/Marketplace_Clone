-- +goose Up
DROP FUNCTION public.marketplace_completed_units(timestamptz, timestamptz);

-- Only the owner can supply a historical clock. The runtime entry point uses database time.
-- +goose StatementBegin
CREATE FUNCTION public.marketplace_completed_units_at(as_of timestamptz)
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
REVOKE ALL ON FUNCTION public.marketplace_completed_units_at(timestamptz) FROM PUBLIC;

-- +goose StatementBegin
CREATE FUNCTION public.marketplace_completed_units()
RETURNS TABLE(product_id uuid, sold_units bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
    SELECT product_id, sold_units
    FROM public.marketplace_completed_units_at(statement_timestamp())
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.marketplace_completed_units() FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.marketplace_completed_units();
DROP FUNCTION public.marketplace_completed_units_at(timestamptz);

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
