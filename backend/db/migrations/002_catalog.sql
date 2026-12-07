-- +goose Up
CREATE TABLE catalog_items (
    id uuid DEFAULT gen_random_uuid(),
    product_type product_type NOT NULL,
    name varchar(255) NOT NULL,
    slug varchar(180) NOT NULL,
    description text NOT NULL,
    status publication_status NOT NULL DEFAULT 'DRAFT',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT catalog_items_pk PRIMARY KEY (id),
    CONSTRAINT catalog_items_slug_uq UNIQUE (slug),
    CONSTRAINT catalog_items_slug_ck CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT catalog_items_name_ck CHECK (name ~ '[^[:space:]]'),
    CONSTRAINT catalog_items_description_ck CHECK (description ~ '[^[:space:]]' AND length(description) <= 10000),
    CONSTRAINT catalog_items_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE products (
    id uuid DEFAULT gen_random_uuid(),
    catalog_item_id uuid NOT NULL,
    platform_id uuid NOT NULL,
    region_id uuid NOT NULL,
    name varchar(255) NOT NULL,
    slug varchar(180) NOT NULL,
    sku varchar(100) NOT NULL,
    reference_price_minor bigint,
    reference_currency varchar(3),
    status publication_status NOT NULL DEFAULT 'DRAFT',
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT products_pk PRIMARY KEY (id),
    CONSTRAINT products_item_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_items(id) ON DELETE RESTRICT,
    CONSTRAINT products_platform_fk FOREIGN KEY (platform_id) REFERENCES platforms(id) ON DELETE RESTRICT,
    CONSTRAINT products_region_fk FOREIGN KEY (region_id) REFERENCES regions(id) ON DELETE RESTRICT,
    CONSTRAINT products_slug_uq UNIQUE (slug),
    CONSTRAINT products_sku_uq UNIQUE (sku),
    CONSTRAINT products_slug_ck CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT products_sku_ck CHECK (sku ~ '^[a-z0-9]+([-_][a-z0-9]+)*$'),
    CONSTRAINT products_name_ck CHECK (name ~ '[^[:space:]]'),
    CONSTRAINT products_reference_price_ck CHECK (
        (reference_price_minor IS NULL AND reference_currency IS NULL)
        OR (reference_price_minor IS NOT NULL AND reference_currency IS NOT NULL
            AND reference_price_minor BETWEEN 1 AND 1000000000 AND reference_currency = 'EUR')
    ),
    CONSTRAINT products_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE game_details (
    catalog_item_id uuid,
    developer varchar(150) NOT NULL,
    publisher varchar(150) NOT NULL,
    release_date date,
    CONSTRAINT game_details_pk PRIMARY KEY (catalog_item_id),
    CONSTRAINT game_details_item_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_items(id) ON DELETE CASCADE,
    CONSTRAINT game_details_names_ck CHECK (developer ~ '[^[:space:]]' AND publisher ~ '[^[:space:]]')
);

CREATE TABLE game_variants (
    product_id uuid,
    edition varchar(100) NOT NULL,
    CONSTRAINT game_variants_pk PRIMARY KEY (product_id),
    CONSTRAINT game_variants_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT game_variants_edition_ck CHECK (edition ~ '[^[:space:]]')
);

CREATE TABLE gift_card_details (
    product_id uuid,
    face_value_minor bigint NOT NULL,
    currency_code varchar(3) NOT NULL,
    CONSTRAINT gift_card_details_pk PRIMARY KEY (product_id),
    CONSTRAINT gift_card_details_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT gift_card_details_value_ck CHECK (face_value_minor BETWEEN 1 AND 1000000000),
    CONSTRAINT gift_card_details_currency_ck CHECK (currency_code IN ('EUR', 'USD'))
);

CREATE TABLE subscription_details (
    product_id uuid,
    duration_value integer NOT NULL,
    duration_unit subscription_duration_unit NOT NULL,
    CONSTRAINT subscription_details_pk PRIMARY KEY (product_id),
    CONSTRAINT subscription_details_product_fk FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE,
    CONSTRAINT subscription_details_duration_ck CHECK (duration_value > 0)
);

CREATE TABLE catalog_item_genres (
    catalog_item_id uuid,
    genre_id uuid,
    CONSTRAINT catalog_item_genres_pk PRIMARY KEY (catalog_item_id, genre_id),
    CONSTRAINT catalog_item_genres_item_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_items(id) ON DELETE CASCADE,
    CONSTRAINT catalog_item_genres_genre_fk FOREIGN KEY (genre_id) REFERENCES genres(id) ON DELETE RESTRICT
);

CREATE TABLE catalog_item_images (
    id uuid DEFAULT gen_random_uuid(),
    catalog_item_id uuid NOT NULL,
    image_url varchar(512) NOT NULL,
    image_type catalog_image_type NOT NULL,
    alt_text varchar(255),
    sort_order integer NOT NULL DEFAULT 0,
    CONSTRAINT catalog_item_images_pk PRIMARY KEY (id),
    CONSTRAINT catalog_item_images_item_fk FOREIGN KEY (catalog_item_id) REFERENCES catalog_items(id) ON DELETE CASCADE,
    CONSTRAINT catalog_item_images_path_ck CHECK (
        image_url ~ '^/[A-Za-z0-9][A-Za-z0-9._/-]*$' AND image_url !~ '//|(^|/)[.]{1,2}(/|$)'
    ),
    CONSTRAINT catalog_item_images_sort_order_ck CHECK (sort_order >= 0)
);

CREATE INDEX catalog_items_name_trgm_idx ON catalog_items USING gin (lower(name) gin_trgm_ops);
CREATE INDEX products_name_trgm_idx ON products USING gin (lower(name) gin_trgm_ops);
CREATE INDEX products_item_idx ON products (catalog_item_id);
CREATE INDEX products_platform_idx ON products (platform_id);
CREATE INDEX products_region_idx ON products (region_id);
CREATE INDEX products_newest_idx ON products (created_at DESC, id DESC);
CREATE INDEX catalog_item_genres_genre_idx ON catalog_item_genres (genre_id, catalog_item_id);
CREATE INDEX catalog_item_images_order_idx ON catalog_item_images (catalog_item_id, sort_order, id);
CREATE UNIQUE INDEX catalog_item_images_cover_uq ON catalog_item_images (catalog_item_id) WHERE image_type = 'COVER';

-- Keep semantic identity and subtype rules shared by public eligibility and the audit.
CREATE VIEW catalog_variant_facts AS
SELECT p.id AS product_id, p.catalog_item_id, p.platform_id, p.region_id, p.status AS product_status,
       (CASE ci.product_type
           WHEN 'GAME' THEN lower(btrim(regexp_replace(gv.edition, '[[:space:]]+', ' ', 'g')))
           WHEN 'DLC' THEN lower(btrim(regexp_replace(gv.edition, '[[:space:]]+', ' ', 'g')))
           WHEN 'GIFT_CARD' THEN gc.currency_code || ':' || gc.face_value_minor::text
           WHEN 'SUBSCRIPTION' THEN CASE sd.duration_unit
               WHEN 'DAY' THEN 'DAY:' || sd.duration_value::text
               WHEN 'MONTH' THEN 'MONTH:' || sd.duration_value::text
               WHEN 'YEAR' THEN 'MONTH:' || (12 * sd.duration_value::bigint)::text
           END
           WHEN 'SOFTWARE' THEN 'SOFTWARE'
       END)::text AS variant_key,
       ((gv.product_id IS NULL OR ci.product_type IN ('GAME', 'DLC'))
        AND (gc.product_id IS NULL OR ci.product_type = 'GIFT_CARD')
        AND (sd.product_id IS NULL OR ci.product_type = 'SUBSCRIPTION')
        AND (gd.catalog_item_id IS NULL OR ci.product_type IN ('GAME', 'DLC'))) AS compatible,
       (ci.product_type <> 'GAME' OR gd.catalog_item_id IS NOT NULL) AS has_required_item_details
FROM products p
JOIN catalog_items ci ON ci.id = p.catalog_item_id
LEFT JOIN game_details gd ON gd.catalog_item_id = ci.id
LEFT JOIN game_variants gv ON gv.product_id = p.id
LEFT JOIN gift_card_details gc ON gc.product_id = p.id
LEFT JOIN subscription_details sd ON sd.product_id = p.id;

CREATE VIEW catalog_visible_items AS
SELECT ci.id
FROM catalog_items ci
LEFT JOIN game_details gd ON gd.catalog_item_id = ci.id
WHERE ci.status = 'PUBLISHED'
  AND (ci.product_type <> 'GAME' OR gd.catalog_item_id IS NOT NULL)
  AND (gd.catalog_item_id IS NULL OR ci.product_type IN ('GAME', 'DLC'))
  AND EXISTS (
      SELECT 1 FROM catalog_item_images img WHERE img.catalog_item_id = ci.id AND img.image_type = 'COVER'
  );

CREATE VIEW catalog_visible_products AS
SELECT facts.product_id AS id
FROM catalog_variant_facts facts
JOIN catalog_visible_items ci ON ci.id = facts.catalog_item_id
JOIN platforms pl ON pl.id = facts.platform_id
JOIN regions rg ON rg.id = facts.region_id
WHERE facts.product_status = 'PUBLISHED' AND pl.is_active AND rg.is_active
  AND facts.compatible AND facts.variant_key IS NOT NULL
  AND NOT EXISTS (
      SELECT 1
      FROM catalog_variant_facts duplicate
      WHERE duplicate.catalog_item_id = facts.catalog_item_id
        AND duplicate.platform_id = facts.platform_id AND duplicate.region_id = facts.region_id
        AND duplicate.variant_key = facts.variant_key AND duplicate.product_id <> facts.product_id
  );

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP VIEW catalog_visible_products;
DROP VIEW catalog_visible_items;
DROP VIEW catalog_variant_facts;
DROP TABLE catalog_item_images;
DROP TABLE catalog_item_genres;
DROP TABLE subscription_details;
DROP TABLE gift_card_details;
DROP TABLE game_variants;
DROP TABLE game_details;
DROP TABLE products;
DROP TABLE catalog_items;
