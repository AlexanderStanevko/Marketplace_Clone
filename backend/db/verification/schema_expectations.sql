SELECT current_setting('server_version_num')::integer / 10000,
       EXISTS (SELECT FROM pg_extension WHERE extname = 'pg_trgm'),
       ARRAY(SELECT tablename::text FROM pg_tables
             WHERE schemaname = 'public' AND tablename <> 'goose_db_version' ORDER BY tablename),
       ARRAY(SELECT typname::text FROM pg_type
             WHERE typnamespace = 'public'::regnamespace AND typtype = 'e' ORDER BY typname),
       ARRAY(SELECT viewname::text FROM pg_views WHERE schemaname = 'public' ORDER BY viewname),
       (SELECT max(version_id) FROM goose_db_version WHERE is_applied),
       EXISTS (SELECT FROM pg_attribute WHERE attrelid = 'orders'::regclass
               AND attname = 'order_number' AND attnotnull AND attidentity = 'a');
