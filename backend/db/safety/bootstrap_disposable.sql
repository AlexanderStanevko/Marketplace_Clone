\set ON_ERROR_STOP on
\getenv target_database VERIFY_DATABASE
\getenv refused_database VERIFY_REFUSED_DATABASE
\getenv owner_role VERIFY_OWNER
\getenv runtime_role VERIFY_RUNTIME
\getenv owner_password VERIFY_OWNER_PASSWORD
\getenv runtime_password VERIFY_RUNTIME_PASSWORD
\getenv marker VERIFY_MARKER

SELECT current_database() = :'target_database' AND session_user = 'marketplace_verify_bootstrap'
       AND NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public') AS authorized \gset
\if :authorized
SELECT format('CREATE ROLE %I LOGIN NOINHERIT PASSWORD %L', :'owner_role', :'owner_password') \gexec
SELECT format('CREATE ROLE %I LOGIN NOINHERIT PASSWORD %L', :'runtime_role', :'runtime_password') \gexec
SELECT format('ALTER DATABASE %I OWNER TO %I', :'target_database', :'owner_role') \gexec
SELECT format('COMMENT ON DATABASE %I IS %L', :'target_database', 'marketplace-disposable:' || :'marker') \gexec
CREATE SCHEMA foundation_verify AUTHORIZATION marketplace_verify_owner;
SELECT format('CREATE DATABASE %I OWNER %I', :'refused_database', :'owner_role') \gexec
\else
DO $$ BEGIN RAISE EXCEPTION 'disposable bootstrap refused'; END $$;
\endif
