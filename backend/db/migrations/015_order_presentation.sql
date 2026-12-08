-- +goose Up
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.order_history(buyer uuid, cursor_id uuid, page_limit integer)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    WITH page AS MATERIALIZED (
        SELECT o.*
        FROM public.orders o
        WHERE o.user_id = buyer AND (cursor_id IS NULL OR (o.created_at, o.id) < (
            SELECT anchor.created_at, anchor.id FROM public.orders anchor
            WHERE anchor.id = cursor_id AND anchor.user_id = buyer
        ))
        ORDER BY o.created_at DESC, o.id DESC
        LIMIT greatest(0, least(page_limit, 21))
    ), ranked AS (
        SELECT item.id, item.order_id, item.offer_id, item.product_name,
               row_number() OVER (PARTITION BY item.order_id ORDER BY item.id) AS position,
               count(*) OVER (PARTITION BY item.order_id) AS line_count,
               sum(item.quantity) OVER (PARTITION BY item.order_id) AS total_quantity
        FROM page JOIN public.order_items item ON item.order_id = page.id
    ), previews AS (
        SELECT item.order_id, max(item.line_count) AS line_count, max(item.total_quantity) AS total_quantity,
               jsonb_agg(jsonb_build_object('id', item.id, 'productName', item.product_name,
                         'imageUrl', image.image_url) ORDER BY item.id) AS items
        FROM ranked item
        LEFT JOIN public.offers offer ON offer.id = item.offer_id
        LEFT JOIN public.products product ON product.id = offer.product_id
        LEFT JOIN public.catalog_item_images image ON image.catalog_item_id = product.catalog_item_id
             AND image.image_type = 'COVER'
        WHERE item.position <= 3
        GROUP BY item.order_id
    )
    SELECT coalesce(jsonb_agg(public.checkout_receipt(orders) ||
        jsonb_build_object('totalQuantity', preview.total_quantity, 'lineCount', preview.line_count,
                           'preview', preview.items)
        ORDER BY orders.created_at DESC, orders.id DESC), '[]'::jsonb)
    FROM page JOIN public.orders orders ON orders.id = page.id
    JOIN previews preview ON preview.order_id = page.id
$$;

CREATE OR REPLACE FUNCTION public.order_details(buyer uuid, purchase_id uuid)
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT jsonb_build_object('order', public.checkout_receipt(purchase), 'items', (
        SELECT jsonb_agg(jsonb_build_object('id', item.id, 'productName', item.product_name,
            'productType', item.product_type, 'platform', item.platform_name, 'region', item.region_name,
            'seller', item.seller_name, 'quantity', item.quantity, 'unitPriceMinor', item.unit_price_minor,
            'lineTotalMinor', item.line_total_minor, 'imageUrl', image.image_url) ORDER BY item.id)
        FROM public.order_items item
        LEFT JOIN public.offers offer ON offer.id = item.offer_id
        LEFT JOIN public.products product ON product.id = offer.product_id
        LEFT JOIN public.catalog_item_images image ON image.catalog_item_id = product.catalog_item_id
             AND image.image_type = 'COVER'
        WHERE item.order_id = purchase.id
    ))
    FROM public.orders purchase WHERE purchase.user_id = buyer AND purchase.id = purchase_id
$$;
-- +goose StatementEnd

-- +goose Down
SELECT foundation_verify.assert_disposable();
-- +goose StatementBegin
CREATE OR REPLACE FUNCTION public.order_history(buyer uuid, cursor_id uuid, page_limit integer)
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

CREATE OR REPLACE FUNCTION public.order_details(buyer uuid, purchase_id uuid)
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
-- +goose StatementEnd
