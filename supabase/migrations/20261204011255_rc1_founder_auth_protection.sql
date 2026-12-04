-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
BEGIN;

CREATE FUNCTION nebula_private.protect_founder_auth()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM nebula_private.pilot_founder f
    JOIN public.pilots p ON p.id = f.pilot_id
    WHERE p.auth_user_id = OLD.id
  ) THEN
    IF TG_OP = 'DELETE' THEN
      RAISE EXCEPTION 'Founding administrator identity is protected' USING ERRCODE = '42501';
    END IF;
    IF NEW.deleted_at IS DISTINCT FROM OLD.deleted_at AND NEW.deleted_at IS NOT NULL
       OR NEW.banned_until IS DISTINCT FROM OLD.banned_until AND NEW.banned_until > now() THEN
      RAISE EXCEPTION 'Founding administrator identity is protected' USING ERRCODE = '42501';
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION nebula_private.protect_founder_auth() FROM PUBLIC, anon, authenticated, service_role;

CREATE TRIGGER nebula_protect_founder_auth
BEFORE UPDATE OF deleted_at, banned_until OR DELETE ON auth.users
FOR EACH ROW EXECUTE FUNCTION nebula_private.protect_founder_auth();

CREATE OR REPLACE FUNCTION nebula_private.pilot_session_allowed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true'
    AND EXISTS (
      SELECT 1 FROM auth.sessions s
      JOIN auth.users u ON u.id = s.user_id
      WHERE s.id = nullif(auth.jwt()->>'session_id', '')::uuid
        AND s.user_id = auth.uid() AND (s.not_after IS NULL OR s.not_after > now())
        AND u.deleted_at IS NULL AND (u.banned_until IS NULL OR u.banned_until <= now())
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.pilots p JOIN nebula_private.pilot_account_state a ON a.pilot_id = p.id
      WHERE p.auth_user_id = auth.uid() AND (a.state <> 'suspended' OR a.suspended_until > now())
    );
$$;

-- Store the existing IRL rank key from ranks instead of searching the key
-- column for a display label such as Bronze. Existing rows are not recalculated.
CREATE OR REPLACE FUNCTION public.recalc_pilot_stats(p_target_pilot_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  v_xp_irl integer;
  v_cnt_irl integer;
  v_xp_sim integer;
  v_cnt_sim integer;
  v_tier_sim text;
  v_tier_irl text;
BEGIN
  IF p_target_pilot_id IS NULL THEN RETURN; END IF;

  SELECT
    coalesce(sum(coalesce(s.xp_final, c.xp_base, 0)) FILTER (WHERE coalesce(c.modo, s.modo, 'irl') = 'irl'), 0),
    count(*) FILTER (WHERE coalesce(c.modo, s.modo, 'irl') = 'irl'),
    coalesce(sum(coalesce(s.xp_final, c.xp_base, 0)) FILTER (WHERE coalesce(c.modo, s.modo, 'irl') = 'sim'), 0),
    count(*) FILTER (WHERE coalesce(c.modo, s.modo, 'irl') = 'sim')
  INTO v_xp_irl, v_cnt_irl, v_xp_sim, v_cnt_sim
  FROM public.submissions s LEFT JOIN public.challenges c ON c.id = s.challenge_id
  WHERE s.pilot_id = p_target_pilot_id AND s.estado = 'aprobado';

  SELECT r.tier INTO v_tier_irl FROM public.ranks r
  WHERE r.xp_min <= greatest(v_xp_irl, 0)
  ORDER BY r.xp_min DESC LIMIT 1;

  v_tier_sim := CASE
    WHEN v_xp_sim >= 50000 THEN 'Onyx'
    WHEN v_xp_sim >= 28000 THEN 'Diamond'
    WHEN v_xp_sim >= 14000 THEN 'Platinum'
    WHEN v_xp_sim >= 6000 THEN 'Gold'
    WHEN v_xp_sim >= 2000 THEN 'Silver'
    ELSE 'Bronze'
  END;

  UPDATE public.pilots
  SET xp_total = v_xp_irl, retos_completados = v_cnt_irl, tier_actual = coalesce(v_tier_irl, tier_actual),
      xp_sim = v_xp_sim, retos_sim_completados = v_cnt_sim, tier_sim = v_tier_sim
  WHERE id = p_target_pilot_id;
END;
$$;

COMMIT;
