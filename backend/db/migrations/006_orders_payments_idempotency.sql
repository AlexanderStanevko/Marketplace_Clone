-- +goose Up
CREATE TABLE orders (
    id uuid DEFAULT gen_random_uuid(),
    order_number bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_id uuid NOT NULL,
    total_minor bigint NOT NULL,
    currency_code varchar(3) NOT NULL DEFAULT 'EUR',
    status varchar(16) NOT NULL DEFAULT 'COMPLETED',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT orders_pk PRIMARY KEY (id),
    CONSTRAINT orders_number_uq UNIQUE (order_number),
    CONSTRAINT orders_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE RESTRICT,
    CONSTRAINT orders_total_ck CHECK (total_minor BETWEEN 1 AND 100000000000),
    CONSTRAINT orders_currency_ck CHECK (currency_code = 'EUR'),
    CONSTRAINT orders_status_ck CHECK (status = 'COMPLETED')
);

CREATE TABLE order_items (
    id uuid DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL,
    offer_id uuid NOT NULL,
    product_name varchar(255) NOT NULL,
    product_type product_type NOT NULL,
    platform_name varchar(100) NOT NULL,
    region_name varchar(100) NOT NULL,
    seller_name varchar(150) NOT NULL,
    unit_price_minor bigint NOT NULL,
    quantity integer NOT NULL,
    line_total_minor bigint NOT NULL,
    CONSTRAINT order_items_pk PRIMARY KEY (id),
    CONSTRAINT order_items_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT,
    CONSTRAINT order_items_offer_fk FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE RESTRICT,
    CONSTRAINT order_items_id_offer_uq UNIQUE (id, offer_id),
    CONSTRAINT order_items_order_offer_uq UNIQUE (order_id, offer_id),
    CONSTRAINT order_items_snapshot_ck CHECK (
        product_name ~ '[^[:space:]]' AND platform_name ~ '[^[:space:]]'
        AND region_name ~ '[^[:space:]]' AND seller_name ~ '[^[:space:]]'
    ),
    CONSTRAINT order_items_unit_price_ck CHECK (unit_price_minor BETWEEN 1 AND 1000000000),
    CONSTRAINT order_items_quantity_ck CHECK (quantity BETWEEN 1 AND 10),
    -- numeric protects the multiplication even when a submitted bigint violates its own bound.
    CONSTRAINT order_items_line_total_ck CHECK (
        line_total_minor BETWEEN 1 AND 10000000000 AND line_total_minor = unit_price_minor::numeric * quantity
    )
);

CREATE TABLE payments (
    id uuid DEFAULT gen_random_uuid(),
    order_id uuid NOT NULL,
    amount_minor bigint NOT NULL,
    currency_code varchar(3) NOT NULL DEFAULT 'EUR',
    provider varchar(16) NOT NULL DEFAULT 'SIMULATED',
    status varchar(16) NOT NULL DEFAULT 'SUCCEEDED',
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT payments_pk PRIMARY KEY (id),
    CONSTRAINT payments_order_uq UNIQUE (order_id),
    CONSTRAINT payments_order_fk FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE RESTRICT,
    CONSTRAINT payments_amount_ck CHECK (amount_minor BETWEEN 1 AND 100000000000),
    CONSTRAINT payments_currency_ck CHECK (currency_code = 'EUR'),
    CONSTRAINT payments_provider_ck CHECK (provider = 'SIMULATED'),
    CONSTRAINT payments_status_ck CHECK (status = 'SUCCEEDED')
);

CREATE TABLE order_item_keys (
    order_item_id uuid,
    digital_key_id uuid,
    offer_id uuid NOT NULL,
    CONSTRAINT order_item_keys_pk PRIMARY KEY (order_item_id, digital_key_id),
    CONSTRAINT order_item_keys_key_uq UNIQUE (digital_key_id),
    CONSTRAINT order_item_keys_item_offer_fk FOREIGN KEY (order_item_id, offer_id)
        REFERENCES order_items(id, offer_id) ON DELETE RESTRICT,
    CONSTRAINT order_item_keys_key_offer_fk FOREIGN KEY (digital_key_id, offer_id)
        REFERENCES digital_keys(id, offer_id) ON DELETE RESTRICT
);

CREATE TABLE idempotency_records (
    id uuid DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    operation idempotency_operation NOT NULL,
    idempotency_key uuid NOT NULL,
    request_hash bytea NOT NULL,
    response_status integer,
    response_payload bytea,
    created_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL,
    CONSTRAINT idempotency_records_pk PRIMARY KEY (id),
    CONSTRAINT idempotency_records_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT idempotency_records_scope_uq UNIQUE (user_id, operation, idempotency_key),
    CONSTRAINT idempotency_records_digest_ck CHECK (octet_length(request_hash) = 32),
    CONSTRAINT idempotency_records_response_ck CHECK (
        (response_status IS NULL AND response_payload IS NULL)
        OR (response_status IS NOT NULL AND response_payload IS NOT NULL
            AND response_status BETWEEN 200 AND 599 AND octet_length(response_payload) BETWEEN 1 AND 65536)
    ),
    CONSTRAINT idempotency_records_expiry_ck CHECK (expires_at > created_at)
);

CREATE INDEX orders_user_history_idx ON orders (user_id, created_at DESC, id DESC);
CREATE INDEX orders_created_at_idx ON orders (created_at);
CREATE INDEX order_items_offer_idx ON order_items (offer_id);
CREATE INDEX idempotency_records_expiry_idx ON idempotency_records (expires_at);

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP TABLE idempotency_records;
DROP TABLE order_item_keys;
DROP TABLE payments;
DROP TABLE order_items;
DROP TABLE orders;
