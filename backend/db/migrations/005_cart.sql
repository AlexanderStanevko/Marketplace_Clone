-- +goose Up
CREATE TABLE carts (
    id uuid DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL,
    version bigint NOT NULL DEFAULT 0,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT carts_pk PRIMARY KEY (id),
    CONSTRAINT carts_user_fk FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT carts_user_uq UNIQUE (user_id),
    CONSTRAINT carts_version_ck CHECK (version >= 0),
    CONSTRAINT carts_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE cart_items (
    id uuid DEFAULT gen_random_uuid(),
    cart_id uuid NOT NULL,
    offer_id uuid NOT NULL,
    quantity integer NOT NULL,
    price_at_add_minor bigint NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT cart_items_pk PRIMARY KEY (id),
    CONSTRAINT cart_items_cart_fk FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
    CONSTRAINT cart_items_offer_fk FOREIGN KEY (offer_id) REFERENCES offers(id) ON DELETE RESTRICT,
    CONSTRAINT cart_items_cart_offer_uq UNIQUE (cart_id, offer_id),
    CONSTRAINT cart_items_quantity_ck CHECK (quantity BETWEEN 1 AND 10),
    CONSTRAINT cart_items_price_ck CHECK (price_at_add_minor BETWEEN 1 AND 1000000000),
    CONSTRAINT cart_items_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE INDEX cart_items_offer_idx ON cart_items (offer_id);

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP TABLE cart_items;
DROP TABLE carts;
