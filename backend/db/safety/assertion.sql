-- Installed by dbverify only in the scratch database. Kept outside migrations.
CREATE FUNCTION foundation_verify.assert_disposable() RETURNS void
LANGUAGE plpgsql SET search_path = pg_catalog AS $guard$
BEGIN
    IF current_setting('marketplace.verify_opt_in', true) IS DISTINCT FROM 'yes'
       OR current_database() !~ '^marketplace_verify_[a-f0-9]{16}$'
       OR current_database() IS DISTINCT FROM current_setting('marketplace.verify_database', true)
       OR session_user <> 'marketplace_verify_owner'
       OR current_user <> session_user
       OR COALESCE(current_setting('marketplace.verify_marker', true), '') !~ '^[a-f0-9]{32}$'
       OR NOT EXISTS (
           SELECT FROM pg_database d
           WHERE d.datname = current_database()
             AND pg_get_userbyid(d.datdba) = session_user
             AND shobj_description(d.oid, 'pg_database') =
                 'marketplace-disposable:' || current_setting('marketplace.verify_marker', true)
       ) THEN
        RAISE EXCEPTION 'disposable database authorization refused' USING ERRCODE = '42501';
    END IF;
END
$guard$;
