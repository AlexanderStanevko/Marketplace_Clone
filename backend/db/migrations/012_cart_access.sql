-- +goose Up
-- +goose StatementBegin
CREATE FUNCTION public.cart_lock_buyer(buyer uuid)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT EXISTS (SELECT FROM public.users WHERE id = buyer AND status = 'ACTIVE' FOR SHARE)
$$;

CREATE FUNCTION public.cart_lock_offers(requested uuid[])
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
    IF cardinality(requested) > 50 THEN
        RAISE EXCEPTION 'too many cart offers';
    END IF;
    PERFORM id FROM public.catalog_items WHERE id IN (
        SELECT p.catalog_item_id FROM public.products p JOIN public.offers o ON o.product_id = p.id WHERE o.id = ANY(requested)
    ) ORDER BY id FOR SHARE;
    PERFORM id FROM public.platforms WHERE id IN (
        SELECT p.platform_id FROM public.products p JOIN public.offers o ON o.product_id = p.id WHERE o.id = ANY(requested)
    ) ORDER BY id FOR SHARE;
    PERFORM id FROM public.regions WHERE id IN (
        SELECT p.region_id FROM public.products p JOIN public.offers o ON o.product_id = p.id WHERE o.id = ANY(requested)
    ) ORDER BY id FOR SHARE;
    PERFORM id FROM public.products WHERE id IN (
        SELECT product_id FROM public.offers WHERE id = ANY(requested)
    ) ORDER BY id FOR SHARE;
    PERFORM id FROM public.sellers WHERE id IN (
        SELECT seller_id FROM public.offers WHERE id = ANY(requested)
    ) ORDER BY id FOR SHARE;
    PERFORM id FROM public.offers WHERE id = ANY(requested) ORDER BY id FOR SHARE;
END
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.cart_lock_buyer(uuid), public.cart_lock_offers(uuid[]) FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.cart_lock_buyer(uuid), public.cart_lock_offers(uuid[]);
