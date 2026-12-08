SELECT foundation_verify.assert_disposable();

DO $verify$
BEGIN
    IF (SELECT count(*) FROM orders) <> 3
       OR (SELECT count(*) FROM payments) <> 3
       OR (SELECT count(*) FROM order_item_keys) <> 5
       OR (SELECT count(*) FROM digital_keys) <> 579
       OR NOT EXISTS (
           SELECT FROM digital_keys key JOIN order_item_keys assignment ON assignment.digital_key_id = key.id
           WHERE key.key_value = 'DEMO-NOT-REDEEMABLE-LAUNCH-001-3' AND key.status = 'SOLD' AND key.sold_at IS NOT NULL
       ) THEN
        RAISE EXCEPTION 'demo replay changed fixture counts or the sold key';
    END IF;
END
$verify$;
