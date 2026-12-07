\set ON_ERROR_STOP on
SELECT foundation_seed.assert_seed();
SAVEPOINT require_fixture_transaction;
RELEASE SAVEPOINT require_fixture_transaction;
SET LOCAL search_path = pg_catalog, public;
SET LOCAL marketplace.seed_clock = '2026-12-04T00:00:00Z';
