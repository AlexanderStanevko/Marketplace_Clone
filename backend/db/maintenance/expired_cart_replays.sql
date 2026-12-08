-- Run one batch as the database owner on the explicitly selected database.
WITH expired AS (
    SELECT id
    FROM public.idempotency_records
    WHERE operation IN ('CART_ADD', 'CART_MERGE', 'CHECKOUT')
      AND response_status IS NOT NULL AND expires_at <= statement_timestamp()
    ORDER BY expires_at, id
    LIMIT 500
    FOR UPDATE SKIP LOCKED
)
DELETE FROM public.idempotency_records AS record
USING expired WHERE record.id = expired.id;
