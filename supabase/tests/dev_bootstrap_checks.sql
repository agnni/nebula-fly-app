-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Run after the DEV bootstrap, signed migrations and public seeds.
BEGIN READ ONLY;

DO $$
BEGIN
  IF (SELECT count(*) FROM public.academy_resources WHERE is_published) <> 18
     OR (SELECT count(*) FROM public.regulations) <> 8
     OR (SELECT count(*) FROM public.ranks) <> 6
     OR (SELECT count(*) FROM public.challenges WHERE modo = 'irl') <> 60
     OR (SELECT count(*) FROM public.challenges WHERE modo = 'sim') <> 60 THEN
    RAISE EXCEPTION 'Unexpected DEV catalogue';
  END IF;

  IF EXISTS (
    SELECT FROM pg_class c
    JOIN pg_namespace n ON n.oid = c.relnamespace
    CROSS JOIN (VALUES ('anon'), ('authenticated')) AS api(role_name)
    WHERE n.nspname = 'public' AND c.relkind = 'r'
      AND (NOT c.relrowsecurity OR has_table_privilege(api.role_name, c.oid, 'TRUNCATE'))
  ) THEN
    RAISE EXCEPTION 'An application table lacks RLS or allows an API role to truncate it';
  END IF;

  IF has_table_privilege('anon', 'public.academy_resources', 'INSERT, UPDATE, DELETE')
     OR has_table_privilege('anon', 'public.spot_sessions', 'SELECT')
     OR has_table_privilege('authenticated', 'public.post_likes', 'INSERT, UPDATE, DELETE')
     OR NOT has_table_privilege('authenticated', 'public.spot_sessions', 'SELECT')
     OR has_function_privilege('anon', 'public.nebula_create_room()', 'EXECUTE')
     OR has_function_privilege('authenticated', 'public.recalc_pilot_stats(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'Unexpected API role privileges after the bootstrap';
  END IF;

  IF EXISTS (SELECT FROM public.challenges WHERE drive_entrega IS NOT NULL)
     OR NOT EXISTS (
       SELECT FROM pg_publication_tables
       WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'spot_sessions'
     ) THEN
    RAISE EXCEPTION 'Unexpected DEV delivery URLs or missing Realtime publication';
  END IF;
END;
$$;

SELECT 'DEV bootstrap catalogue and privilege checks passed';

ROLLBACK;
