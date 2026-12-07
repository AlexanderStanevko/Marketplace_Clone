CREATE SCHEMA foundation_seed;
REVOKE ALL ON SCHEMA foundation_seed FROM PUBLIC;

CREATE FUNCTION foundation_seed.assert_seed() RETURNS void
LANGUAGE sql SET search_path = pg_catalog
RETURN foundation_verify.assert_disposable();
