-- Additional launch stock for the explicitly purchasable fixture offers.
DO $guard$
BEGIN
    IF current_setting('marketplace.demo_seed_opt_in', true) IS DISTINCT FROM 'yes' THEN
        RAISE EXCEPTION 'demo seed authorization refused';
    END IF;
END
$guard$;
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;

WITH slots AS (
    -- The base fixtures provide two available slots for offer 001 and one for the other listed offers.
    SELECT number, CASE WHEN number = 1 THEN 2 ELSE 1 END AS base_slots
    FROM unnest(ARRAY[1, 2, 6, 7, 8, 9, 10]) number
    UNION ALL SELECT number, 1 FROM generate_series(101, 112) number
), eligible AS (
    SELECT offer.offer_id, slots.base_slots
    FROM slots
    JOIN public.marketplace_offer_availability offer ON
        offer.offer_id = ('00000008-0000-4000-8000-' || lpad(slots.number::text, 12, '0'))::uuid
)
INSERT INTO public.digital_keys (id, offer_id, key_value, status, created_at, updated_at)
SELECT md5('marketplace.neon.demo.stock.v1:' || eligible.offer_id || ':' || slot)::uuid,
       eligible.offer_id, 'DEMO-NOT-REDEEMABLE-LAUNCH-' || right(eligible.offer_id::text, 3) || '-' || slot,
       'AVAILABLE', current_setting('marketplace.seed_clock')::timestamptz,
       current_setting('marketplace.seed_clock')::timestamptz
FROM eligible
CROSS JOIN LATERAL generate_series(eligible.base_slots + 1, 30) slot
ON CONFLICT (id) DO NOTHING;
