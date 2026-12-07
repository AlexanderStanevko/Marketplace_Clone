-- +goose Up
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TYPE product_type AS ENUM ('GAME', 'DLC', 'GIFT_CARD', 'SUBSCRIPTION', 'SOFTWARE');
CREATE TYPE publication_status AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');
CREATE TYPE catalog_image_type AS ENUM ('COVER', 'BANNER', 'SCREENSHOT');
CREATE TYPE subscription_duration_unit AS ENUM ('DAY', 'MONTH', 'YEAR');
CREATE TYPE seller_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE offer_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE digital_key_status AS ENUM ('AVAILABLE', 'SOLD', 'INVALID');
CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE');
CREATE TYPE idempotency_operation AS ENUM ('CART_ADD', 'CART_MERGE', 'CHECKOUT');
CREATE TYPE homepage_section_type AS ENUM ('HERO_BANNERS', 'BEST_SELLERS', 'DEALS', 'NEW_ARRIVALS');

CREATE TABLE platforms (
    id uuid DEFAULT gen_random_uuid(),
    code varchar(50) NOT NULL,
    name varchar(100) NOT NULL,
    icon_url varchar(512),
    is_active boolean NOT NULL DEFAULT true,
    CONSTRAINT platforms_pk PRIMARY KEY (id),
    CONSTRAINT platforms_code_uq UNIQUE (code),
    CONSTRAINT platforms_code_ck CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT platforms_name_ck CHECK (name ~ '[^[:space:]]'),
    CONSTRAINT platforms_icon_url_ck CHECK (icon_url IS NULL OR icon_url ~ '[^[:space:]]')
);

CREATE TABLE regions (
    id uuid DEFAULT gen_random_uuid(),
    code varchar(50) NOT NULL,
    name varchar(100) NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    CONSTRAINT regions_pk PRIMARY KEY (id),
    CONSTRAINT regions_code_uq UNIQUE (code),
    CONSTRAINT regions_code_ck CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT regions_name_ck CHECK (name ~ '[^[:space:]]')
);

CREATE TABLE genres (
    id uuid DEFAULT gen_random_uuid(),
    code varchar(50) NOT NULL,
    name varchar(100) NOT NULL,
    CONSTRAINT genres_pk PRIMARY KEY (id),
    CONSTRAINT genres_code_uq UNIQUE (code),
    CONSTRAINT genres_code_ck CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT genres_name_ck CHECK (name ~ '[^[:space:]]')
);

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP TABLE genres;
DROP TABLE regions;
DROP TABLE platforms;
DROP TYPE homepage_section_type;
DROP TYPE idempotency_operation;
DROP TYPE user_status;
DROP TYPE digital_key_status;
DROP TYPE offer_status;
DROP TYPE seller_status;
DROP TYPE subscription_duration_unit;
DROP TYPE catalog_image_type;
DROP TYPE publication_status;
DROP TYPE product_type;
-- pg_trgm may have been installed before the application.
