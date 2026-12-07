-- Fingerprints only. Never return definitions, defaults or view text to the caller.
WITH relations AS (
    SELECT c.*
    FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
    WHERE n.nspname = 'public' AND c.relname <> 'goose_db_version'
      AND NOT EXISTS (SELECT FROM pg_depend d WHERE d.classid = 'pg_class'::regclass
                      AND d.objid = c.oid AND d.deptype = 'e')
), manifest AS (
    SELECT 'relation' AS kind, c.relname::text AS name,
           ROW(c.relkind, c.relpersistence, c.relrowsecurity, c.relforcerowsecurity, c.reloptions,
               CASE WHEN c.relkind IN ('v', 'm') THEN pg_get_viewdef(c.oid, false) END,
               CASE WHEN c.relkind = 'p' THEN pg_get_partkeydef(c.oid) END,
               pg_get_expr(c.relpartbound, c.oid))::text AS definition
    FROM relations c WHERE c.relkind IN ('r', 'p', 'f', 'v', 'm')
    UNION ALL
    SELECT 'column', c.relname || '.' || a.attname,
           ROW(dense_rank() OVER (PARTITION BY c.oid ORDER BY a.attnum), format_type(a.atttypid, a.atttypmod),
               a.attnotnull, a.attidentity, a.attgenerated, a.attcollation::regcollation::text,
               pg_get_expr(d.adbin, d.adrelid))::text
    FROM relations c JOIN pg_attribute a ON a.attrelid = c.oid
    LEFT JOIN pg_attrdef d ON d.adrelid = c.oid AND d.adnum = a.attnum
    WHERE c.relkind IN ('r', 'p', 'f', 'v', 'm') AND a.attnum > 0 AND NOT a.attisdropped
    UNION ALL
    SELECT 'constraint', c.relname || '.' || co.conname,
           ROW(pg_get_constraintdef(co.oid, false), co.convalidated, co.conenforced)::text
    FROM relations c JOIN pg_constraint co ON co.conrelid = c.oid
    UNION ALL
    SELECT 'index', idx.relname, ROW(pg_get_indexdef(i.indexrelid), i.indisvalid, i.indisready)::text
    FROM relations c JOIN pg_index i ON i.indrelid = c.oid JOIN relations idx ON idx.oid = i.indexrelid
    UNION ALL
    SELECT 'sequence', c.relname, ROW(s.seqtypid::regtype, s.seqstart, s.seqincrement, s.seqmax,
           s.seqmin, s.seqcache, s.seqcycle, pg_describe_object(d.refclassid, d.refobjid, d.refobjsubid))::text
    FROM relations c JOIN pg_sequence s ON s.seqrelid = c.oid
    LEFT JOIN pg_depend d ON d.classid = 'pg_class'::regclass AND d.objid = c.oid AND d.deptype IN ('a', 'i')
    UNION ALL
    SELECT 'enum', t.typname, array_agg(e.enumlabel ORDER BY e.enumsortorder)::text
    FROM pg_type t JOIN pg_enum e ON e.enumtypid = t.oid
    WHERE t.typnamespace = 'public'::regnamespace
    GROUP BY t.typname
    UNION ALL
    SELECT 'function', p.proname || '(' || pg_get_function_identity_arguments(p.oid) || ')',
           pg_get_functiondef(p.oid)
    FROM pg_proc p
    WHERE p.pronamespace = 'public'::regnamespace AND p.prokind IN ('f', 'p', 'w')
      AND NOT EXISTS (SELECT FROM pg_depend d WHERE d.classid = 'pg_proc'::regclass
                      AND d.objid = p.oid AND d.deptype = 'e')
    UNION ALL
    SELECT 'trigger', c.relname || '.' || t.tgname, pg_get_triggerdef(t.oid, false)
    FROM relations c JOIN pg_trigger t ON t.tgrelid = c.oid WHERE NOT t.tgisinternal
    UNION ALL
    SELECT 'policy', c.relname || '.' || p.polname,
           ROW(p.polcmd, p.polpermissive, p.polroles, pg_get_expr(p.polqual,c.oid),
               pg_get_expr(p.polwithcheck,c.oid))::text
    FROM relations c JOIN pg_policy p ON p.polrelid = c.oid
    UNION ALL
    SELECT 'extension', e.extname, ROW(n.nspname, e.extversion)::text
    FROM pg_extension e JOIN pg_namespace n ON n.oid = e.extnamespace
)
SELECT kind, name, md5(definition) FROM manifest ORDER BY kind, name;
