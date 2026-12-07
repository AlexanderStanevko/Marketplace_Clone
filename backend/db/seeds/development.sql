\set ON_ERROR_STOP on
BEGIN;
SELECT foundation_development.assert_development();
\ir fixture.sql
\ir ../audit.sql
COMMIT;
