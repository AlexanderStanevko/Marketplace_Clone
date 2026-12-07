\set ON_ERROR_STOP on
\getenv owner_password DEV_OWNER_PASSWORD
\getenv refused_database DEV_REFUSED_DATABASE
SELECT current_database() ~ '^marketplace_dev_verify_[a-f0-9]{16}$'
       AND session_user = 'marketplace_verify_bootstrap'
       AND :'refused_database' ~ '^marketplace_dev_verify_[a-f0-9]{16}$'
       AND :'refused_database' <> current_database()
       AND NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public') AS authorized \gset
\if :authorized
CREATE ROLE marketplace_dev_owner LOGIN NOINHERIT PASSWORD :'owner_password';
SELECT format('ALTER DATABASE %I OWNER TO marketplace_dev_owner', current_database()) \gexec
SELECT format('CREATE DATABASE %I OWNER marketplace_dev_owner', :'refused_database') \gexec

-- This authorization exists only in the run-owned development exercise.
CREATE SCHEMA foundation_devtest;
REVOKE ALL ON SCHEMA foundation_devtest FROM PUBLIC;
CREATE FUNCTION foundation_devtest.assert_test_instance() RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog AS $guard$
BEGIN
    IF current_database() !~ '^marketplace_dev_verify_[a-f0-9]{16}$'
       OR session_user <> 'marketplace_dev_owner'
       OR current_setting('marketplace.dev_test_opt_in', true) IS DISTINCT FROM 'yes' THEN
        RAISE EXCEPTION 'development test instance authorization refused' USING ERRCODE = '42501';
    END IF;
END
$guard$;
GRANT USAGE ON SCHEMA foundation_devtest TO marketplace_dev_owner;
\else
DO $$ BEGIN RAISE EXCEPTION 'development test bootstrap refused'; END $$;
\endif
