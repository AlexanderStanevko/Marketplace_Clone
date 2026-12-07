CREATE SCHEMA foundation_development;
REVOKE ALL ON SCHEMA foundation_development FROM PUBLIC;

CREATE FUNCTION foundation_development.assert_development() RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog AS $guard$
BEGIN
    IF current_setting('marketplace.development_opt_in', true) IS DISTINCT FROM 'yes'
       OR current_database() !~ '^marketplace_dev_[a-z0-9_]{1,47}$'
       OR current_database() IS DISTINCT FROM current_setting('marketplace.development_database', true)
       OR session_user <> 'marketplace_dev_owner'
       OR current_user <> session_user
       OR COALESCE(current_setting('marketplace.development_marker', true), '') !~ '^[a-f0-9]{32}$'
       OR NOT EXISTS (
           SELECT FROM pg_database db
           JOIN pg_roles role ON role.rolname = session_user
           WHERE db.datname = current_database()
             AND pg_get_userbyid(db.datdba) = session_user
             AND role.rolcanlogin AND NOT role.rolsuper AND NOT role.rolcreatedb
             AND NOT role.rolcreaterole AND NOT role.rolreplication AND NOT role.rolbypassrls
             AND NOT EXISTS (SELECT FROM pg_auth_members membership WHERE membership.member = role.oid)
             AND shobj_description(db.oid, 'pg_database') =
                 'marketplace-development:' || current_setting('marketplace.development_marker', true)
       ) THEN
        RAISE EXCEPTION 'development database authorization refused' USING ERRCODE = '42501';
    END IF;
END
$guard$;

CREATE SCHEMA foundation_seed;
REVOKE ALL ON SCHEMA foundation_seed FROM PUBLIC;

CREATE FUNCTION foundation_seed.assert_seed() RETURNS void
LANGUAGE sql SET search_path = pg_catalog
RETURN foundation_development.assert_development();
