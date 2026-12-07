-- +goose Up
CREATE TABLE users (
    id uuid DEFAULT gen_random_uuid(),
    email varchar(254) NOT NULL,
    password_hash varchar(512) NOT NULL,
    display_name varchar(100) NOT NULL,
    status user_status NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_pk PRIMARY KEY (id),
    CONSTRAINT users_email_uq UNIQUE (email),
    CONSTRAINT users_email_canonical_ck CHECK (
        email COLLATE "C" = lower(btrim(email) COLLATE "C")
        AND email COLLATE "C" ~ '^[!-?A-~]+@[a-z0-9][a-z0-9.-]*$'
    ),
    CONSTRAINT users_password_hash_ck CHECK (password_hash LIKE '$argon2id$%'),
    CONSTRAINT users_display_name_ck CHECK (display_name ~ '[^[:space:]]'),
    CONSTRAINT users_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE sessions (
    id uuid DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    token_hash bytea NOT NULL,
    csrf_token_hash bytea NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    revoked_at timestamptz,
    CONSTRAINT sessions_pk PRIMARY KEY (id),
    CONSTRAINT sessions_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT sessions_token_hash_uq UNIQUE (token_hash),
    CONSTRAINT sessions_digest_size_ck CHECK (octet_length(token_hash) = 32 AND octet_length(csrf_token_hash) = 32),
    CONSTRAINT sessions_timestamps_ck CHECK (
        expires_at > created_at AND (revoked_at IS NULL OR revoked_at >= created_at)
    )
);

CREATE INDEX sessions_user_idx ON sessions (user_id);
CREATE INDEX sessions_expiry_idx ON sessions (expires_at);

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP TABLE sessions;
DROP TABLE users;
