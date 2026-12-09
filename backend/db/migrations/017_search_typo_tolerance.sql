-- +goose Up
CREATE EXTENSION IF NOT EXISTS fuzzystrmatch WITH SCHEMA public;

-- +goose Down
-- The extension may have been installed independently of this migration.
SELECT 1;
