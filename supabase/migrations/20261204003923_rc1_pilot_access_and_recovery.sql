-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Requires the established Nebula Fly schema and recovery functions.
BEGIN;

CREATE TABLE nebula_private.pilot_founder (
  singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
  pilot_id uuid NOT NULL REFERENCES public.pilots (id) ON DELETE RESTRICT
);
CREATE TABLE nebula_private.pilot_account_state (
  pilot_id uuid PRIMARY KEY REFERENCES public.pilots (id) ON DELETE RESTRICT,
  state text NOT NULL CHECK (state IN ('suspended', 'blocked', 'archived')),
  suspended_until timestamptz,
  CHECK ((state = 'suspended') = (suspended_until IS NOT NULL))
);
CREATE TABLE nebula_private.pilot_admin_audit (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_id uuid NOT NULL,
  target_id uuid NOT NULL,
  action text NOT NULL,
  recorded_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE nebula_private.pilot_recovery_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester uuid NOT NULL REFERENCES auth.users (id) ON DELETE CASCADE,
  pilot_id uuid NOT NULL REFERENCES public.pilots (id) ON DELETE RESTRICT,
  contact_email text NOT NULL,
  state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'approved', 'rejected', 'used', 'expired')),
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz,
  reviewed_by uuid,
  CHECK ((state IN ('approved', 'used', 'expired')) = (expires_at IS NOT NULL))
);
CREATE UNIQUE INDEX pilot_recovery_one_open_per_requester ON nebula_private.pilot_recovery_requests (requester)
  WHERE state IN ('pending', 'approved');
CREATE UNIQUE INDEX pilot_recovery_one_approved_per_pilot ON nebula_private.pilot_recovery_requests (pilot_id)
  WHERE state = 'approved';

ALTER TABLE nebula_private.pilot_founder ENABLE ROW LEVEL SECURITY;
ALTER TABLE nebula_private.pilot_account_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE nebula_private.pilot_admin_audit ENABLE ROW LEVEL SECURITY;
ALTER TABLE nebula_private.pilot_recovery_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON nebula_private.pilot_founder, nebula_private.pilot_account_state,
  nebula_private.pilot_admin_audit, nebula_private.pilot_recovery_requests FROM PUBLIC, anon, authenticated;

-- Founder enrollment is an out-of-band owner-verified operation per environment.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM nebula_private.pilot_claim_codes WHERE used_at IS NULL AND expires_at > now()) THEN
    RAISE EXCEPTION 'Resolve active legacy recovery codes before applying RC1';
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.pg_roles
    WHERE rolname = 'authenticator' AND coalesce(rolconfig, '{}')::text LIKE '%pgrst.db_pre_request%'
  ) THEN
    RAISE EXCEPTION 'Review the existing Data API pre-request hook before applying RC1';
  END IF;
END;
$$;

CREATE FUNCTION nebula_private.enroll_pilot_founder(p_auth_user_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE target uuid;
BEGIN
  SELECT p.id INTO STRICT target FROM public.pilots p JOIN auth.users u ON u.id = p.auth_user_id
  WHERE p.auth_user_id = p_auth_user_id AND p.role = 'admin' AND u.email_confirmed_at IS NOT NULL;
  INSERT INTO nebula_private.pilot_founder (pilot_id) VALUES (target);
END;
$$;
REVOKE ALL ON FUNCTION nebula_private.enroll_pilot_founder(uuid) FROM PUBLIC, anon, authenticated, service_role;

CREATE FUNCTION nebula_private.pilot_session_allowed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
    AND coalesce(auth.jwt()->>'is_anonymous', 'false') <> 'true'
    AND EXISTS (
      SELECT 1 FROM auth.sessions s
      WHERE s.id = nullif(auth.jwt()->>'session_id', '')::uuid
        AND s.user_id = auth.uid() AND (s.not_after IS NULL OR s.not_after > now())
    )
    AND NOT EXISTS (
      SELECT 1 FROM public.pilots p JOIN nebula_private.pilot_account_state a ON a.pilot_id = p.id
      WHERE p.auth_user_id = auth.uid() AND (a.state <> 'suspended' OR a.suspended_until > now())
    );
$$;
REVOKE ALL ON FUNCTION nebula_private.pilot_session_allowed() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION nebula_private.pilot_session_allowed() TO authenticated;

CREATE OR REPLACE FUNCTION nebula_private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT nebula_private.pilot_session_allowed() AND EXISTS (
    SELECT 1 FROM public.pilots WHERE auth_user_id = auth.uid() AND role = 'admin'
  );
$$;

CREATE FUNCTION public.nebula_guard_data_request()
RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
BEGIN
  IF current_user = 'authenticated' THEN
    IF NOT nebula_private.pilot_session_allowed() THEN
      RAISE EXCEPTION 'Nebula access unavailable for this session' USING ERRCODE = '42501';
    END IF;
  END IF;
END;
$$;
REVOKE ALL ON FUNCTION public.nebula_guard_data_request() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.nebula_guard_data_request() TO anon, authenticated, service_role;
ALTER ROLE authenticator SET pgrst.db_pre_request = 'public.nebula_guard_data_request';

-- Also enforce access through RLS when the REST pre-request hook does not run.
DO $$
DECLARE relation text;
BEGIN
  FOREACH relation IN ARRAY ARRAY[
    'pilots','academy_resources','challenges','cinematic_posts','post_likes','ranks',
    'regulation_feedback','regulations','spot_comments','spot_favorites','spot_sessions','spots','submissions'
  ] LOOP
    EXECUTE format(
      'CREATE POLICY nebula_active_pilot_session ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT nebula_private.pilot_session_allowed())) WITH CHECK ((SELECT nebula_private.pilot_session_allowed()))',
      relation
    );
  END LOOP;
END;
$$;

DROP POLICY "Lectura feedback normatividad" ON public.regulation_feedback;
CREATE POLICY nebula_regulation_feedback_private ON public.regulation_feedback
FOR SELECT TO authenticated USING (
  (SELECT nebula_private.is_admin()) OR EXISTS (
    SELECT 1 FROM public.pilots p WHERE p.id = pilot_id AND p.auth_user_id = (SELECT auth.uid())
  )
);
DROP POLICY "Pilotos envian feedback normatividad" ON public.regulation_feedback;
CREATE POLICY nebula_regulation_feedback_owned_insert ON public.regulation_feedback
FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM public.pilots p WHERE p.id = pilot_id AND p.auth_user_id = (SELECT auth.uid()))
);

CREATE OR REPLACE FUNCTION nebula_private.protect_pilot_fields()
RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER SET search_path = ''
AS $$
DECLARE
  allowed text[] := ARRAY[
    'nombre_real','nombre_piloto','nombre_corto','especialidad','drone_principal',
    'foto_url','instagram','ciudad','estilos_vuelo','bio','gear_setup','youtube',
    'tiktok','facebook','website','tag_piloto'
  ];
BEGIN
  IF current_user IN ('anon', 'authenticated')
     AND (to_jsonb(NEW) - allowed) IS DISTINCT FROM (to_jsonb(OLD) - allowed) THEN
    RAISE EXCEPTION 'Protected pilot fields' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION nebula_private.protect_founder()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  IF (EXISTS (SELECT 1 FROM nebula_private.pilot_founder WHERE pilot_id = OLD.id)
      OR (OLD.role = 'admin' AND NOT EXISTS (SELECT 1 FROM nebula_private.pilot_founder)))
     AND (NEW.role IS DISTINCT FROM OLD.role OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id
          OR NEW.legacy_id IS DISTINCT FROM OLD.legacy_id OR NEW.activo IS DISTINCT FROM OLD.activo) THEN
    RAISE EXCEPTION 'Founding administrator is protected' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION nebula_private.protect_founder() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER nebula_protect_founder BEFORE UPDATE ON public.pilots
FOR EACH ROW EXECUTE FUNCTION nebula_private.protect_founder();

CREATE FUNCTION public.nebula_admin_access()
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT nebula_private.is_admin(); $$;

CREATE FUNCTION public.nebula_account_access()
RETURNS boolean LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT nebula_private.pilot_session_allowed(); $$;

CREATE FUNCTION nebula_private.pilot_admin_actor()
RETURNS uuid LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE actor uuid;
BEGIN
  IF NOT nebula_private.is_admin() THEN
    RAISE EXCEPTION 'Administrative permission required' USING ERRCODE = '42501';
  END IF;
  SELECT id INTO STRICT actor FROM public.pilots WHERE auth_user_id = auth.uid();
  RETURN actor;
END;
$$;
REVOKE ALL ON FUNCTION nebula_private.pilot_admin_actor() FROM PUBLIC, anon, authenticated;

CREATE FUNCTION public.nebula_manage_pilot(p_pilot_id uuid, p_action text, p_until timestamptz DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  actor uuid := nebula_private.pilot_admin_actor();
  founder uuid;
  target public.pilots;
  previous_state text;
BEGIN
  SELECT pilot_id INTO founder FROM nebula_private.pilot_founder;
  IF founder IS NULL THEN
    RAISE EXCEPTION 'Founding administrator verification pending' USING ERRCODE = '42501';
  END IF;
  IF p_pilot_id IS NULL OR p_pilot_id IN (founder, actor) THEN
    RAISE EXCEPTION 'Protected account' USING ERRCODE = '42501';
  END IF;
  SELECT * INTO STRICT target FROM public.pilots WHERE id = p_pilot_id FOR UPDATE;
  DELETE FROM nebula_private.pilot_account_state
  WHERE pilot_id = target.id AND state = 'suspended' AND suspended_until <= now();
  SELECT state INTO previous_state FROM nebula_private.pilot_account_state WHERE pilot_id = target.id;
  IF p_action IS NULL OR target.auth_user_id IS NULL OR previous_state = 'archived'
     OR (target.role = 'admin' AND actor <> founder) THEN
    RAISE EXCEPTION 'Account action unavailable' USING ERRCODE = '42501';
  END IF;

  CASE p_action
    WHEN 'promote' THEN
      IF actor <> founder OR target.role <> 'pilot' OR previous_state IS NOT NULL THEN
        RAISE EXCEPTION 'Account action unavailable' USING ERRCODE = '42501';
      END IF;
      UPDATE public.pilots SET role = 'admin' WHERE id = target.id;
    WHEN 'demote' THEN
      IF actor <> founder OR target.role <> 'admin' THEN
        RAISE EXCEPTION 'Account action unavailable' USING ERRCODE = '42501';
      END IF;
      UPDATE public.pilots SET role = 'pilot' WHERE id = target.id;
    WHEN 'reactivate' THEN
      IF previous_state IS NULL THEN RAISE EXCEPTION 'Account is already active'; END IF;
      DELETE FROM nebula_private.pilot_account_state WHERE pilot_id = target.id;
    ELSE
      IF p_action NOT IN ('suspend', 'block', 'archive') THEN RAISE EXCEPTION 'Invalid account action'; END IF;
      IF p_action = 'suspend' AND (p_until IS NULL OR p_until <= now() OR p_until > now() + interval '365 days') THEN
        RAISE EXCEPTION 'Invalid suspension date';
      END IF;
      IF p_action = 'archive' AND (previous_state IS DISTINCT FROM 'blocked' OR target.role <> 'pilot') THEN
        RAISE EXCEPTION 'Block the pilot account before archiving';
      END IF;
      INSERT INTO nebula_private.pilot_account_state (pilot_id, state, suspended_until)
      VALUES (target.id, CASE p_action WHEN 'suspend' THEN 'suspended' WHEN 'block' THEN 'blocked' ELSE 'archived' END,
              CASE WHEN p_action = 'suspend' THEN p_until END)
      ON CONFLICT (pilot_id) DO UPDATE SET state = EXCLUDED.state, suspended_until = EXCLUDED.suspended_until;
  END CASE;

  IF p_action <> 'reactivate' THEN
    DELETE FROM auth.sessions WHERE user_id = target.auth_user_id;
  END IF;
  INSERT INTO nebula_private.pilot_admin_audit (actor_id, target_id, action) VALUES (actor, target.id, p_action);
END;
$$;

CREATE FUNCTION public.nebula_pilot_accounts()
RETURNS TABLE (pilot_id uuid, founder boolean, state text, suspended_until timestamptz, can_manage boolean, can_change_role boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  PERFORM nebula_private.pilot_admin_actor();
  RETURN QUERY
  SELECT p.id, f.pilot_id IS NOT NULL,
    CASE WHEN a.state = 'suspended' AND a.suspended_until <= now() THEN 'active'
         ELSE coalesce(a.state, 'active') END,
    CASE WHEN a.suspended_until > now() THEN a.suspended_until END,
    p.auth_user_id IS NOT NULL AND p.auth_user_id <> auth.uid() AND f.pilot_id IS NULL
      AND coalesce(a.state, '') <> 'archived' AND EXISTS (
        SELECT 1 FROM nebula_private.pilot_founder founder
        JOIN public.pilots owner ON owner.id = founder.pilot_id
        WHERE p.role = 'pilot' OR owner.auth_user_id = auth.uid()
      ),
    p.auth_user_id IS NOT NULL AND p.auth_user_id <> auth.uid() AND f.pilot_id IS NULL
      AND coalesce(a.state, '') <> 'archived' AND EXISTS (
        SELECT 1 FROM nebula_private.pilot_founder founder
        JOIN public.pilots owner ON owner.id = founder.pilot_id WHERE owner.auth_user_id = auth.uid()
      )
  FROM public.pilots p
  LEFT JOIN nebula_private.pilot_founder f ON f.pilot_id = p.id
  LEFT JOIN nebula_private.pilot_account_state a ON a.pilot_id = p.id;
END;
$$;

CREATE FUNCTION public.nebula_request_pilot_recovery(p_legacy_id text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  requester_id uuid := auth.uid();
  recipient text;
  target_id uuid;
BEGIN
  IF NOT nebula_private.pilot_session_allowed() THEN
    RAISE EXCEPTION 'Valid session required' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(requester_id::text, 0));
  SELECT email INTO recipient FROM auth.users WHERE id = requester_id AND email_confirmed_at IS NOT NULL;
  IF recipient IS NULL OR EXISTS (SELECT 1 FROM public.pilots WHERE auth_user_id = requester_id) THEN
    RAISE EXCEPTION 'Recovery unavailable' USING ERRCODE = '42501';
  END IF;
  UPDATE nebula_private.pilot_recovery_requests SET state = 'expired'
  WHERE requester = requester_id AND state = 'approved' AND expires_at <= now();

  SELECT p.id INTO target_id FROM public.pilots p
  WHERE p.legacy_id = trim(p_legacy_id) AND p.auth_user_id IS NULL AND p.role = 'pilot'
    AND NOT EXISTS (SELECT 1 FROM nebula_private.pilot_account_state a WHERE a.pilot_id = p.id);
  IF target_id IS NULL THEN RETURN; END IF;

  -- The public response is the same for missing, ineligible, and duplicate profiles.
  INSERT INTO nebula_private.pilot_recovery_requests (requester, pilot_id, contact_email)
  VALUES (requester_id, target_id, recipient) ON CONFLICT DO NOTHING;
END;
$$;

CREATE FUNCTION public.nebula_pilot_recovery_queue()
RETURNS TABLE (request_id uuid, legacy_id text, pilot_name text, contact_email text, requested_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  PERFORM nebula_private.pilot_admin_actor();
  RETURN QUERY
  SELECT r.id, p.legacy_id, p.nombre_piloto, r.contact_email, r.created_at
  FROM nebula_private.pilot_recovery_requests r JOIN public.pilots p ON p.id = r.pilot_id
  WHERE r.state = 'pending' ORDER BY r.created_at;
END;
$$;

CREATE FUNCTION public.nebula_pilot_audit()
RETURNS TABLE (event_id uuid, administrator uuid, target uuid, action text, recorded_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
BEGIN
  PERFORM nebula_private.pilot_admin_actor();
  RETURN QUERY SELECT a.id, a.actor_id, a.target_id, a.action, a.recorded_at
  FROM nebula_private.pilot_admin_audit a ORDER BY a.recorded_at DESC, a.id DESC LIMIT 50;
END;
$$;

CREATE FUNCTION public.nebula_review_pilot_recovery(p_request_id uuid, p_approve boolean)
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  actor uuid := nebula_private.pilot_admin_actor();
  request nebula_private.pilot_recovery_requests;
  target uuid;
  ticket text;
BEGIN
  SELECT pilot_id INTO STRICT target FROM nebula_private.pilot_recovery_requests WHERE id = p_request_id;
  PERFORM 1 FROM public.pilots WHERE id = target FOR UPDATE;
  SELECT * INTO STRICT request FROM nebula_private.pilot_recovery_requests WHERE id = p_request_id FOR UPDATE;
  IF request.state <> 'pending' OR p_approve IS NULL THEN RAISE EXCEPTION 'Request unavailable'; END IF;
  IF p_approve THEN
    IF NOT EXISTS (SELECT 1 FROM public.pilots WHERE id = target AND auth_user_id IS NULL AND role = 'pilot')
      OR EXISTS (SELECT 1 FROM nebula_private.pilot_account_state WHERE pilot_id = target)
      OR EXISTS (SELECT 1 FROM public.pilots WHERE auth_user_id = request.requester)
      OR NOT EXISTS (
        SELECT 1 FROM auth.users WHERE id = request.requester AND email = request.contact_email
          AND email_confirmed_at IS NOT NULL
      ) THEN
      RAISE EXCEPTION 'Request unavailable';
    END IF;
    UPDATE nebula_private.pilot_recovery_requests SET state = 'expired'
    WHERE pilot_id = target AND state = 'approved' AND expires_at <= now();
    UPDATE nebula_private.pilot_recovery_requests
    SET state = 'approved', reviewed_by = actor, expires_at = now() + interval '7 days'
    WHERE id = p_request_id RETURNING expires_at INTO request.expires_at;

    ticket := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
    INSERT INTO nebula_private.pilot_claim_codes (pilot_id, code_hash, expires_at)
    VALUES (target, encode(sha256(convert_to(ticket, 'UTF8')), 'hex'), request.expires_at)
    ON CONFLICT (pilot_id) DO UPDATE SET code_hash = EXCLUDED.code_hash, created_at = now(),
      expires_at = EXCLUDED.expires_at, used_at = NULL, used_by = NULL;
  ELSE
    UPDATE nebula_private.pilot_recovery_requests SET state = 'rejected', reviewed_by = actor WHERE id = p_request_id;
  END IF;
  INSERT INTO nebula_private.pilot_admin_audit (actor_id, target_id, action)
  VALUES (actor, target, CASE WHEN p_approve THEN 'recovery_approved' ELSE 'recovery_rejected' END);
  RETURN ticket;
END;
$$;

REVOKE EXECUTE ON FUNCTION public.generate_pilot_claim_code(uuid) FROM PUBLIC, anon, authenticated, service_role;
CREATE OR REPLACE FUNCTION public.redeem_pilot_claim_code(p_code text)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  requester_id uuid := auth.uid();
  request nebula_private.pilot_recovery_requests;
  target_id uuid;
  ticket_hash text;
BEGIN
  IF NOT nebula_private.pilot_session_allowed() THEN
    RAISE EXCEPTION 'Valid session required' USING ERRCODE = '42501';
  END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended(requester_id::text, 0));
  IF p_code IS NULL OR lower(trim(p_code)) !~ '^[0-9a-f]{64}$'
     OR EXISTS (SELECT 1 FROM public.pilots WHERE auth_user_id = requester_id) THEN
    RAISE EXCEPTION 'Recovery unavailable';
  END IF;
  ticket_hash := encode(sha256(convert_to(lower(trim(p_code)), 'UTF8')), 'hex');

  SELECT pilot_id INTO target_id FROM nebula_private.pilot_recovery_requests
  WHERE requester = requester_id AND state = 'approved' AND expires_at > now();
  PERFORM 1 FROM public.pilots WHERE id = target_id AND auth_user_id IS NULL AND role = 'pilot' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Recovery unavailable'; END IF;
  SELECT * INTO request FROM nebula_private.pilot_recovery_requests
  WHERE requester = requester_id AND pilot_id = target_id AND state = 'approved' AND expires_at > now()
  FOR UPDATE;
  IF NOT FOUND OR NOT EXISTS (
    SELECT 1 FROM auth.users WHERE id = requester_id AND email = request.contact_email AND email_confirmed_at IS NOT NULL
  ) THEN RAISE EXCEPTION 'Recovery unavailable'; END IF;

  UPDATE nebula_private.pilot_claim_codes SET used_at = now(), used_by = requester_id
  WHERE pilot_id = target_id AND code_hash = ticket_hash AND used_at IS NULL AND expires_at > now();
  IF NOT FOUND THEN RAISE EXCEPTION 'Recovery unavailable'; END IF;

  UPDATE public.pilots SET auth_user_id = requester_id WHERE id = target_id;
  UPDATE nebula_private.pilot_recovery_requests SET state = 'used' WHERE id = request.id;
  UPDATE nebula_private.pilot_recovery_requests SET state = 'rejected'
  WHERE pilot_id = target_id AND state = 'pending';
  INSERT INTO nebula_private.pilot_admin_audit (actor_id, target_id, action)
  VALUES (target_id, target_id, 'recovery_used');
END;
$$;

REVOKE ALL ON FUNCTION public.nebula_admin_access(), public.nebula_account_access(), public.nebula_manage_pilot(uuid,text,timestamptz),
 public.nebula_pilot_accounts(), public.nebula_request_pilot_recovery(text), public.nebula_pilot_recovery_queue(),
 public.nebula_review_pilot_recovery(uuid,boolean), public.nebula_pilot_audit(), public.redeem_pilot_claim_code(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.nebula_admin_access(), public.nebula_account_access(), public.nebula_manage_pilot(uuid,text,timestamptz),
 public.nebula_pilot_accounts(), public.nebula_request_pilot_recovery(text), public.nebula_pilot_recovery_queue(),
 public.nebula_review_pilot_recovery(uuid,boolean), public.nebula_pilot_audit(), public.redeem_pilot_claim_code(text) TO authenticated;

NOTIFY pgrst, 'reload config';
NOTIFY pgrst, 'reload schema';
COMMIT;
