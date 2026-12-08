-- +goose Up
-- +goose StatementBegin
CREATE FUNCTION public.identity_register(address text, name text, encoded_hash text)
RETURNS uuid LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    INSERT INTO public.users (email, display_name, password_hash) VALUES (address, name, encoded_hash)
    RETURNING id
$$;
CREATE FUNCTION public.identity_credentials(address text)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT jsonb_build_object('id', id, 'password_hash', u.password_hash, 'active', status = 'ACTIVE')
    FROM public.users u WHERE email = address
$$;
CREATE FUNCTION public.identity_start_session(buyer uuid, token_digest bytea, csrf_digest bytea)
RETURNS jsonb
LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    WITH active_buyer AS (
        SELECT u.id, u.email, u.display_name FROM public.users u
        WHERE u.id = buyer AND u.status = 'ACTIVE' FOR SHARE
    ), session AS (
        INSERT INTO public.sessions (user_id, token_hash, csrf_token_hash, created_at, expires_at)
        SELECT active_buyer.id, token_digest, csrf_digest, statement_timestamp(),
               statement_timestamp() + interval '168 hours' FROM active_buyer
        RETURNING sessions.expires_at
    )
    SELECT jsonb_build_object('id', a.id, 'email', a.email, 'display_name', a.display_name, 'expires_at', s.expires_at)
    FROM active_buyer a CROSS JOIN session s
$$;
CREATE FUNCTION public.identity_session(token_digest bytea)
RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$
    SELECT jsonb_build_object('id', u.id, 'email', u.email, 'display_name', u.display_name,
                              'expires_at', s.expires_at, 'csrf_digest', encode(s.csrf_token_hash, 'hex'))
    FROM public.sessions s JOIN public.users u ON u.id = s.user_id
    WHERE s.token_hash = token_digest AND s.revoked_at IS NULL
      AND s.expires_at > statement_timestamp() AND u.status = 'ACTIVE'
$$;
CREATE FUNCTION public.identity_revoke_session(token_digest bytea)
RETURNS void LANGUAGE sql VOLATILE SECURITY DEFINER SET search_path = pg_catalog AS $$
    UPDATE public.sessions SET revoked_at = greatest(statement_timestamp(), created_at)
    WHERE token_hash = token_digest AND revoked_at IS NULL AND expires_at > statement_timestamp()
$$;
-- +goose StatementEnd

REVOKE ALL ON FUNCTION public.identity_register(text, text, text),
    public.identity_credentials(text), public.identity_start_session(uuid, bytea, bytea),
    public.identity_session(bytea), public.identity_revoke_session(bytea) FROM PUBLIC;

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP FUNCTION public.identity_register(text, text, text),
    public.identity_credentials(text), public.identity_start_session(uuid, bytea, bytea),
    public.identity_session(bytea), public.identity_revoke_session(bytea);
