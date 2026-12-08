-- +goose Up
-- +goose StatementBegin
CREATE FUNCTION public.checkout_receipt(purchase public.orders)
RETURNS jsonb LANGUAGE sql STABLE SET search_path = pg_catalog AS $$
    SELECT jsonb_build_object('id', purchase.id, 'orderNumber', purchase.order_number::text,
        'totalMinor', purchase.total_minor, 'currency', purchase.currency_code,
        'status', purchase.status, 'createdAt', purchase.created_at)
$$;

CREATE FUNCTION public.lock_commercial_offers(requested uuid[], exclusive boolean)
RETURNS void LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
    IF cardinality(requested) > 50 THEN
        RAISE EXCEPTION 'too many commercial offers';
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
    IF exclusive THEN
        PERFORM id FROM public.offers WHERE id = ANY(requested) ORDER BY id FOR UPDATE;
    ELSE
        PERFORM id FROM public.offers WHERE id = ANY(requested) ORDER BY id FOR SHARE;
    END IF;
END
$$;

CREATE OR REPLACE FUNCTION public.cart_lock_offers(requested uuid[])
RETURNS void LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT public.lock_commercial_offers(requested, false)
$$;

CREATE FUNCTION public.checkout_lock_offers(requested uuid[])
RETURNS void LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT public.lock_commercial_offers(requested, true)
$$;

CREATE FUNCTION public.checkout_lock_keys(buyer uuid, basket uuid)
RETURNS uuid[] LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT coalesce(array_agg(locked.id ORDER BY locked.id), ARRAY[]::uuid[])
    FROM (
        SELECT key.id
        FROM public.digital_keys key
        WHERE key.status = 'AVAILABLE' AND key.id IN (
            SELECT candidate.id
            FROM public.carts cart JOIN public.cart_items line ON line.cart_id = cart.id
            CROSS JOIN LATERAL (
                SELECT id FROM public.digital_keys
                WHERE offer_id = line.offer_id AND status = 'AVAILABLE'
                ORDER BY id LIMIT line.quantity
            ) candidate
            WHERE cart.id = basket AND cart.user_id = buyer
        )
        ORDER BY key.id FOR UPDATE
    ) locked
$$;

CREATE FUNCTION public.checkout_write_purchase(buyer uuid, basket uuid, keys uuid[])
RETURNS jsonb LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
DECLARE
    receipt public.orders%ROWTYPE;
    quantity integer;
    amount bigint;
    affected integer;
BEGIN
    IF cardinality(keys) NOT BETWEEN 1 AND 100 OR NOT EXISTS (
        SELECT FROM public.carts WHERE id = basket AND user_id = buyer
    ) THEN
        RAISE EXCEPTION 'invalid purchase scope';
    END IF;
    SELECT sum(line.quantity), sum(line.quantity * offer.price_minor)
    INTO quantity, amount
    FROM public.cart_items line JOIN public.marketplace_offer_availability offer USING (offer_id)
    WHERE line.cart_id = basket;
    IF quantity IS DISTINCT FROM cardinality(keys) OR EXISTS (
        SELECT FROM public.cart_items line WHERE line.cart_id = basket AND line.quantity <> (
            SELECT count(*) FROM public.digital_keys key
            WHERE key.id = ANY(keys) AND key.offer_id = line.offer_id AND key.status = 'AVAILABLE'
        )
    ) THEN
        RAISE EXCEPTION 'unmatched allocation';
    END IF;
    INSERT INTO public.orders (user_id, total_minor, created_at)
    VALUES (buyer, amount, statement_timestamp()) RETURNING * INTO receipt;
    INSERT INTO public.order_items
        (order_id, offer_id, product_name, product_type, platform_name, region_name, seller_name,
         unit_price_minor, quantity, line_total_minor)
    SELECT receipt.id, line.offer_id, facts.name, facts.product_type, facts.platform_name, facts.region_name,
           offer.seller_name, offer.price_minor, line.quantity, offer.price_minor * line.quantity
    FROM public.cart_items line JOIN public.marketplace_offer_availability offer USING (offer_id)
    JOIN public.catalog_product_facts facts ON facts.id = offer.product_id
    WHERE line.cart_id = basket ORDER BY line.offer_id;

    UPDATE public.digital_keys SET status = 'SOLD', sold_at = receipt.created_at,
        updated_at = greatest(updated_at, receipt.created_at)
    WHERE id = ANY(keys) AND status = 'AVAILABLE';
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected <> quantity THEN
        RAISE EXCEPTION 'incomplete allocation';
    END IF;
    INSERT INTO public.order_item_keys (order_item_id, digital_key_id, offer_id)
    SELECT line.id, key.id, key.offer_id
    FROM public.digital_keys key JOIN public.order_items line ON line.offer_id = key.offer_id
    WHERE key.id = ANY(keys) AND line.order_id = receipt.id;
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected <> quantity THEN
        RAISE EXCEPTION 'incomplete key assignment';
    END IF;
    INSERT INTO public.payments (order_id, amount_minor) VALUES (receipt.id, amount);
    RETURN public.checkout_receipt(receipt);
END
$$;

CREATE FUNCTION public.order_history(buyer uuid, cursor_id uuid, page_limit integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT coalesce(jsonb_agg(purchase.receipt ORDER BY purchase.created_at DESC, purchase.id DESC), '[]'::jsonb)
    FROM (
        SELECT public.checkout_receipt(o) AS receipt, o.created_at, o.id
        FROM public.orders o
        WHERE o.user_id = buyer AND (cursor_id IS NULL OR (o.created_at, o.id) < (
            SELECT before.created_at, before.id FROM public.orders before
            WHERE before.id = cursor_id AND before.user_id = buyer
        ))
        ORDER BY o.created_at DESC, o.id DESC
        LIMIT greatest(0, least(page_limit, 21))
    ) purchase
$$;

CREATE FUNCTION public.order_details(buyer uuid, purchase_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT jsonb_build_object('order', public.checkout_receipt(purchase), 'items', (
        SELECT jsonb_agg(jsonb_build_object('id', item.id, 'productName', item.product_name,
            'productType', item.product_type, 'platform', item.platform_name, 'region', item.region_name,
            'seller', item.seller_name, 'quantity', item.quantity, 'unitPriceMinor', item.unit_price_minor,
            'lineTotalMinor', item.line_total_minor) ORDER BY item.id)
        FROM public.order_items item WHERE item.order_id = purchase.id
    ))
    FROM public.orders purchase WHERE purchase.user_id = buyer AND purchase.id = purchase_id
$$;

CREATE FUNCTION public.order_keys(buyer uuid, purchase_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT coalesce(jsonb_agg(jsonb_build_object('id', key.id, 'lineId', item.id, 'value', key.key_value)
        ORDER BY item.id, key.id), '[]'::jsonb)
    FROM public.orders purchase
    JOIN public.order_items item ON item.order_id = purchase.id
    JOIN public.order_item_keys assignment ON assignment.order_item_id = item.id
    JOIN public.digital_keys key ON key.id = assignment.digital_key_id AND key.status = 'SOLD'
    WHERE purchase.user_id = buyer AND purchase.id = purchase_id
    GROUP BY purchase.id
$$;
-- +goose StatementEnd
REVOKE ALL ON FUNCTION public.lock_commercial_offers(uuid[], boolean), public.checkout_lock_offers(uuid[]),
    public.checkout_lock_keys(uuid, uuid), public.checkout_write_purchase(uuid, uuid, uuid[]),
    public.checkout_receipt(public.orders), public.order_history(uuid, uuid, integer),
    public.order_details(uuid, uuid), public.order_keys(uuid, uuid) FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.checkout_write_purchase(uuid, uuid, uuid[]), public.checkout_lock_keys(uuid, uuid),
    public.checkout_lock_offers(uuid[]), public.order_history(uuid, uuid, integer),
    public.order_details(uuid, uuid), public.order_keys(uuid, uuid);
DROP FUNCTION public.checkout_receipt(public.orders);
-- Earlier cart grants belong to the unchanged public wrapper.
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.cart_lock_offers(requested uuid[])
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
BEGIN
    IF cardinality(requested) > 50 THEN RAISE EXCEPTION 'too many cart offers'; END IF;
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
DROP FUNCTION public.lock_commercial_offers(uuid[], boolean);
