-- +goose Up
CREATE TABLE homepage_sections (
    id uuid DEFAULT gen_random_uuid(),
    code varchar(50) NOT NULL,
    section_type homepage_section_type NOT NULL,
    title_key varchar(150),
    sort_order integer NOT NULL DEFAULT 0,
    items_limit integer NOT NULL,
    is_active boolean NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT homepage_sections_pk PRIMARY KEY (id),
    CONSTRAINT homepage_sections_code_uq UNIQUE (code),
    CONSTRAINT homepage_sections_code_ck CHECK (code ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    CONSTRAINT homepage_sections_title_key_ck CHECK (title_key IS NULL OR title_key ~ '^homepage[.][a-zA-Z0-9]+$'),
    CONSTRAINT homepage_sections_sort_order_ck CHECK (sort_order >= 0),
    CONSTRAINT homepage_sections_items_limit_ck CHECK (items_limit BETWEEN 1 AND 48),
    CONSTRAINT homepage_sections_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE TABLE banners (
    id uuid DEFAULT gen_random_uuid(),
    section_id uuid NOT NULL,
    title varchar(150) NOT NULL,
    description varchar(4000),
    image_url varchar(512) NOT NULL,
    target_path varchar(512) NOT NULL,
    sort_order integer NOT NULL DEFAULT 0,
    is_active boolean NOT NULL DEFAULT true,
    starts_at timestamptz,
    ends_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT banners_pk PRIMARY KEY (id),
    CONSTRAINT banners_section_fk FOREIGN KEY (section_id) REFERENCES homepage_sections(id) ON DELETE CASCADE,
    CONSTRAINT banners_title_ck CHECK (title ~ '[^[:space:]]'),
    CONSTRAINT banners_image_path_ck CHECK (
        image_url ~ '^/[A-Za-z0-9][A-Za-z0-9._/-]*$' AND image_url !~ '//|(^|/)[.]{1,2}(/|$)'
    ),
    CONSTRAINT banners_target_path_ck CHECK (target_path ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[-a-z0-9]+)*)?$'),
    CONSTRAINT banners_sort_order_ck CHECK (sort_order >= 0),
    CONSTRAINT banners_window_ck CHECK (starts_at IS NULL OR ends_at IS NULL OR ends_at > starts_at),
    CONSTRAINT banners_timestamps_ck CHECK (updated_at >= created_at)
);

CREATE INDEX homepage_sections_active_order_idx ON homepage_sections (sort_order, id) WHERE is_active;
CREATE INDEX banners_section_order_idx ON banners (section_id, sort_order, id);

-- +goose Down
SELECT foundation_verify.assert_disposable();
DROP TABLE banners;
DROP TABLE homepage_sections;
