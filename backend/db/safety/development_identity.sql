SELECT current_database() = $1 AND current_database() ~ '^marketplace_dev_[a-z0-9_]{1,47}$'
       AND session_user = 'marketplace_dev_owner' AND current_user = session_user
       AND pg_get_userbyid(db.datdba) = session_user
       AND role.rolcanlogin AND NOT role.rolsuper AND NOT role.rolcreatedb
       AND NOT role.rolcreaterole AND NOT role.rolreplication AND NOT role.rolbypassrls
       AND NOT EXISTS (SELECT FROM pg_auth_members membership WHERE membership.member = role.oid)
       AND shobj_description(db.oid, 'pg_database') IS NULL
       AND NOT EXISTS (SELECT FROM pg_class WHERE relnamespace = 'public'::regnamespace
                       AND relkind IN ('r', 'p', 'v', 'm', 'f', 'S'))
       AND to_regnamespace('foundation_verify') IS NULL
       AND to_regnamespace('foundation_development') IS NULL
       AND to_regnamespace('foundation_seed') IS NULL
FROM pg_database db
JOIN pg_roles role ON role.rolname = session_user
WHERE db.datname = current_database();
