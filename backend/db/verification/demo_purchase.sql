SELECT foundation_verify.assert_disposable();

DO $verify$
DECLARE
    buyer constant uuid := '00000010-0000-4000-8000-000000000001';
    offer constant uuid := '00000008-0000-4000-8000-000000000001';
    basket uuid;
    chosen uuid;
BEGIN
    IF (SELECT count(*) FROM marketplace_offer_availability WHERE available_quantity = 30) <> 19
       OR (SELECT available_quantity FROM marketplace_offer_availability
           WHERE offer_id = '00000008-0000-4000-8000-000000000005') IS DISTINCT FROM 0
       OR EXISTS (
           SELECT FROM digital_keys WHERE key_value LIKE 'DEMO-NOT-REDEEMABLE-LAUNCH-%'
           AND offer_id IN ('00000008-0000-4000-8000-000000000003', '00000008-0000-4000-8000-000000000004',
                            '00000008-0000-4000-8000-000000000005', '00000008-0000-4000-8000-000000000011',
                            '00000008-0000-4000-8000-000000000012')
       )
       OR (SELECT count(*) FROM public.marketplace_completed_units()) <> 2
       OR (SELECT count(*) FROM banners WHERE is_active AND starts_at <= now() AND (ends_at IS NULL OR ends_at > now())) <> 1
       OR (SELECT count(*) FROM users) <> 1
       OR EXISTS (SELECT FROM sessions) OR EXISTS (SELECT FROM carts)
    THEN
        RAISE EXCEPTION 'demo fixture expectations failed';
    END IF;

    INSERT INTO carts (user_id) VALUES (buyer) RETURNING id INTO basket;
    INSERT INTO cart_items (cart_id, offer_id, quantity, price_at_add_minor)
    VALUES (basket, offer, 1, 1500);
    SELECT id INTO STRICT chosen FROM digital_keys
    WHERE offer_id = offer AND key_value = 'DEMO-NOT-REDEEMABLE-LAUNCH-001-3'
    FOR UPDATE;
    PERFORM public.checkout_write_purchase(buyer, basket, ARRAY[chosen]);
    DELETE FROM cart_items WHERE cart_id = basket;
END
$verify$;
