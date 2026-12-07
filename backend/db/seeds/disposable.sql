\set ON_ERROR_STOP on
BEGIN;
SELECT foundation_verify.assert_disposable();
\ir fixture.sql
\ir ../audit.sql
COMMIT;
