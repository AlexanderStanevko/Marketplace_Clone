-- name: ClaimReplay :execrows
INSERT INTO idempotency_records (user_id, operation, idempotency_key, request_hash, expires_at)
VALUES (sqlc.arg(buyer), sqlc.arg(operation), sqlc.arg(replay_key), sqlc.arg(digest),
        clock_timestamp() + sqlc.arg(retention)::interval)
ON CONFLICT (user_id, operation, idempotency_key) DO NOTHING;

-- name: ReadReplay :one
SELECT request_hash, response_status, response_payload, (expires_at <= clock_timestamp())::boolean AS expired
FROM idempotency_records
WHERE user_id = sqlc.arg(buyer) AND operation = sqlc.arg(operation) AND idempotency_key = sqlc.arg(replay_key)
FOR UPDATE;

-- name: CompleteReplay :exec
UPDATE idempotency_records SET response_status = sqlc.arg(status), response_payload = sqlc.arg(payload)
WHERE user_id = sqlc.arg(buyer) AND operation = sqlc.arg(operation) AND idempotency_key = sqlc.arg(replay_key);
