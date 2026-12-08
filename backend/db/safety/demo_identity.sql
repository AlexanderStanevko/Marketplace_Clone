SELECT current_database() = $1::name
   AND session_user = $2::name AND current_user = session_user
   AND current_setting('server_version_num')::integer / 10000 = $3::integer
   AND EXISTS (
       SELECT FROM pg_database
       WHERE datname = current_database() AND pg_get_userbyid(datdba) = session_user
   )
   AND (
       SELECT array_agg(version_id ORDER BY version_id)
       FROM (
           SELECT DISTINCT ON (version_id) version_id, is_applied
           FROM public.goose_db_version
           ORDER BY version_id, id DESC
       ) latest WHERE is_applied
   ) = ARRAY(SELECT generate_series(0::bigint, $4::bigint))
   AND NOT EXISTS (
       SELECT FROM public.users
       WHERE id = '00000010-0000-4000-8000-000000000001'
         AND (email <> 'fixture-buyer@example.invalid' OR status <> 'INACTIVE')
   )
   AND NOT EXISTS (
       SELECT FROM public.orders
       WHERE id IN ('00000011-0000-4000-8000-000000000001', '00000011-0000-4000-8000-000000000002')
         AND user_id <> '00000010-0000-4000-8000-000000000001'
   );
