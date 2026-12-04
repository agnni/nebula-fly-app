-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Read-only structural checks for established Nebula environments.
BEGIN READ ONLY;

DO $$
DECLARE name text;
BEGIN
  FOREACH name IN ARRAY ARRAY[
    'public.pilots', 'public.academy_resources', 'public.challenges', 'public.ranks',
    'public.submissions', 'public.cinematic_posts', 'public.post_likes', 'public.spots',
    'public.spot_comments', 'public.spot_favorites', 'public.spot_sessions',
    'public.regulations', 'public.regulation_feedback', 'nebula_private.pilot_claim_codes',
    'auth.users', 'auth.sessions'
  ] LOOP
    IF to_regclass(name) IS NULL THEN RAISE EXCEPTION 'Required relation is missing: %', name; END IF;
  END LOOP;
  FOREACH name IN ARRAY ARRAY[
    'nebula_private.is_admin()', 'nebula_private.protect_pilot_fields()',
    'nebula_private.protect_submission_fields()', 'public.recalc_pilot_stats(uuid)',
    'public.generate_pilot_claim_code(uuid)', 'public.redeem_pilot_claim_code(text)'
  ] LOOP
    IF to_regprocedure(name) IS NULL THEN RAISE EXCEPTION 'Required function is missing: %', name; END IF;
  END LOOP;
  IF (SELECT count(*) FROM information_schema.columns WHERE table_schema='public' AND table_name='ranks'
      AND column_name IN ('tier','xp_min')) <> 2 THEN
    RAISE EXCEPTION 'Verify the existing IRL rank key and thresholds';
  END IF;
  IF to_regclass('nebula_private.pilot_founder') IS NULL THEN
    IF EXISTS (SELECT 1 FROM nebula_private.pilot_claim_codes WHERE used_at IS NULL AND expires_at > now()) THEN
      RAISE EXCEPTION 'Resolve active recovery codes before replacing the legacy workflow';
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticator' AND coalesce(rolconfig,'{}')::text LIKE '%pgrst.db_pre_request%') THEN
      RAISE EXCEPTION 'Review the existing pre-request configuration before applying RC1';
    END IF;
    IF (SELECT count(*) FROM pg_policies WHERE schemaname='public' AND tablename='regulation_feedback'
        AND policyname IN ('Lectura feedback normatividad','Pilotos envian feedback normatividad')) <> 2 THEN
      RAISE EXCEPTION 'Reconcile the existing regulation feedback policies before applying RC1';
    END IF;
  END IF;
END;
$$;

SELECT current_database() AS database, current_setting('server_version') AS postgres_version,
  (SELECT count(*) FROM public.academy_resources) AS academy,
  (SELECT count(*) FROM public.regulations) AS regulations,
  (SELECT count(*) FROM public.challenges WHERE modo='irl') AS irl,
  (SELECT count(*) FROM public.challenges WHERE modo='sim') AS sim,
  to_regclass('nebula_private.pilot_founder') IS NOT NULL AS rc1_access_installed,
  EXISTS (SELECT FROM pg_trigger WHERE tgrelid='auth.users'::regclass
    AND tgname='nebula_protect_founder_auth' AND tgenabled <> 'D') AS founder_auth_guard;

ROLLBACK;
