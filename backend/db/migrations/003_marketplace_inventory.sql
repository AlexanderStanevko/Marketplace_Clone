-- +goose Up
CREATE TABLE sellers (
    id uuid DEFAULT gen_random_uuid(),
    name varchar(150) NOT NULL,
    description varchar(4000),
    logo_url varchar(512),
    positive_feedback_count integer NOT NULL DEFAULT 0,
    total_feedback_count integer NOT NULL DEFAULT 0,
    status seller_status NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT sellers_pk PRIMARY KEY (id),
    CONSTRAINT sellers_name_ck CHECK (name ~ '[^[:space:]]'),
    CONSTRAINT sellers_feedback_ck CHECK (
        positive_feedback_count >= 0 AND total_feedback_count >= positive_feedback_count
    ),
    CONSTRAINT sellers_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE offers (
    id uuid DEFAULT gen_random_uuid(),
    product_id uuid NOT NULL,
    seller_id uuid NOT NULL,
    price_minor bigint NOT NULL,
    currency_code varchar(3) NOT NULL DEFAULT 'EUR',
    status offer_status NOT NULL DEFAULT 'ACTIVE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT offers_pk PRIMARY KEY (id),
    CONSTRAINT offers_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE RESTRICT,
    CONSTRAINT offers_seller_fk FOREIGN KEY (seller_id) REFERENCES sellers(id) ON DELETE RESTRICT,
    CONSTRAINT offers_product_seller_uq UNIQUE (product_id, seller_id),
    CONSTRAINT offers_price_ck CHECK (price_minor BETWEEN 1 AND 1000000000),
    CONSTRAINT offers_currency_ck CHECK (currency_code = 'EUR'),
    CONSTRAINT offers_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE digital_keys (
    id uuid DEFAULT gen_random_uuid(),
    offer_id uuid NOT NULL,
    key_value varchar(512) NOT NULL,
    status digital_key_status NOT NULL DEFAULT 'AVAILABLE',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    sold_at timestamptz,
    CONSTRAINT digital_keys_pk PRIMARY KEY (id),
    CONSTRAINT digital_keys_offer_fk FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE RESTRICT,
    CONSTRAINT digital_keys_id_offer_uq UNIQUE (id, offer_id),
    CONSTRAINT digital_keys_value_uq UNIQUE (key_value),
    CONSTRAINT digital_keys_value_ck CHECK (key_value ~ '[^[:space:]]'),
    CONSTRAINT digital_keys_sold_state_ck CHECK ((status = 'SOLD') = (sold_at IS NOT NULL)),
    CONSTRAINT digital_keys_timestamps_ck CHECK (updated_at >= created_at AND (sold_at IS NULL OR sold_at >= created_at))
);

CREATE INDEX offers_product_price_idx ON offers (product_id, price_minor);
CREATE INDEX offers_seller_idx ON offers (seller_id);
CREATE INDEX digital_keys_offer_idx ON digital_keys (offer_id);
CREATE INDEX digital_keys_available_idx ON digital_keys (offer_id, id) WHERE status = 'AVAILABLE';

CREATE VIEW marketplace_offer_availability AS
SELECT o.id AS offer_id, o.product_id, o.seller_id, o.price_minor, o.currency_code,
       s.name AS seller_name, s.positive_feedback_count, s.total_feedback_count,
       count_available.quantity AS available_quantity
FROM offers o
-- Keep visibility scoped to the offer's product so point and bounded batch reads
-- do not expand the entire nested catalog plan before applying the offer filters.
JOIN LATERAL (
    SELECT id FROM catalog_visible_products WHERE id = o.product_id OFFSET 0
) p ON true
JOIN sellers s ON s.id = o.seller_id
CROSS JOIN LATERAL (
    SELECT count(*) AS quantity FROM digital_keys k WHERE k.offer_id = o.id AND k.status = 'AVAILABLE'
) count_available
WHERE o.status = 'ACTIVE' AND s.status = 'ACTIVE';

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP VIEW marketplace_offer_availability;
DROP TABLE digital_keys;
DROP TABLE offers;
DROP TABLE sellers;
