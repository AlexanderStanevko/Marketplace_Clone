-- name: RegisterBuyer :one
SELECT public.identity_register(sqlc.arg(email)::text, sqlc.arg(display_name)::text, sqlc.arg(password_hash)::text)::uuid AS id;

-- name: FindBuyerCredentials :one
WITH result AS MATERIALIZED (SELECT public.identity_credentials(sqlc.arg(email)::text)::jsonb AS data)
SELECT (data->>'id')::uuid AS user_id, (data->>'password_hash')::text AS password_hash,
       (data->>'active')::boolean AS active FROM result WHERE data IS NOT NULL;

-- name: StartBuyerSession :one
WITH result AS MATERIALIZED (
    SELECT public.identity_start_session(sqlc.arg(buyer_id)::uuid, sqlc.arg(token_digest)::bytea, sqlc.arg(csrf_digest)::bytea)::jsonb AS data
)
SELECT (data->>'id')::uuid AS id, (data->>'email')::text AS email, (data->>'display_name')::text AS display_name,
       (data->>'expires_at')::timestamptz AS expires_at FROM result WHERE data IS NOT NULL;

-- name: FindBuyerSession :one
WITH result AS MATERIALIZED (SELECT public.identity_session(sqlc.arg(token_digest)::bytea)::jsonb AS data)
SELECT (data->>'id')::uuid AS id, (data->>'email')::text AS email, (data->>'display_name')::text AS display_name,
       (data->>'expires_at')::timestamptz AS expires_at, decode(data->>'csrf_digest', 'hex')::bytea AS csrf_digest
FROM result WHERE data IS NOT NULL;

-- name: RevokeBuyerSession :exec
SELECT public.identity_revoke_session(sqlc.arg(token_digest)::bytea);
