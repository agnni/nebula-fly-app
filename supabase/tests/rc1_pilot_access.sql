-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- LOCAL candidate. Execute after the migration in an isolated rollback transaction.
BEGIN;

CREATE FUNCTION pg_temp.check_result(ok boolean, label text) RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  IF ok IS DISTINCT FROM true THEN RAISE EXCEPTION 'FAIL: %', label; END IF;
END;
$$;

CREATE FUNCTION pg_temp.denied(statement text, label text, expected text DEFAULT '42501') RETURNS void
LANGUAGE plpgsql AS $$
BEGIN
  BEGIN
    EXECUTE statement;
  EXCEPTION WHEN OTHERS THEN
    IF SQLSTATE <> expected THEN RAISE EXCEPTION 'FAIL: % (state %)', label, SQLSTATE; END IF;
    RETURN;
  END;
  RAISE EXCEPTION 'FAIL: % was allowed', label;
END;
$$;

CREATE FUNCTION pg_temp.jwt(test_user integer) RETURNS text
LANGUAGE sql AS $$
  SELECT set_config('request.jwt.claims', jsonb_build_object(
    'sub', '41000000-0000-4000-8000-00000000000' || test_user,
    'session_id', '42000000-0000-4000-8000-00000000000' || test_user,
    'role', 'authenticated')::text, true);
$$;

INSERT INTO auth.users (id, email, aud, role, email_confirmed_at, raw_app_meta_data, raw_user_meta_data)
SELECT ('41000000-0000-4000-8000-00000000000' || i)::uuid, 'rc1-fixture-' || i || '@example.invalid',
       'authenticated', 'authenticated', now(), '{"provider":"email","providers":["email"]}', '{}'
FROM generate_series(1, 5) AS n(i);
INSERT INTO auth.sessions (id, user_id, created_at, updated_at)
SELECT ('42000000-0000-4000-8000-00000000000' || i)::uuid,
       ('41000000-0000-4000-8000-00000000000' || i)::uuid, now(), now()
FROM generate_series(1, 5) AS n(i);
INSERT INTO public.pilots (id, auth_user_id, legacy_id, nombre_real, nombre_piloto, nombre_corto, role, tier_actual, xp_total)
SELECT ('43000000-0000-4000-8000-00000000000' || i)::uuid,
       CASE WHEN i <= 3 THEN ('41000000-0000-4000-8000-00000000000' || i)::uuid END,
       'RC1-SYNTHETIC-' || i, 'Synthetic pilot', 'Synthetic pilot', 'QA',
       CASE WHEN i <= 2 THEN 'admin' ELSE 'pilot' END, (SELECT tier FROM public.ranks ORDER BY tier LIMIT 1), 137
FROM generate_series(1, 4) AS n(i);

-- Check the configured founder if present, then test incomplete setup.
SELECT set_config('nebula.rc1_enrolled_pilot', coalesce(
  (SELECT pilot_id::text FROM nebula_private.pilot_founder), ''
), true);
SELECT pg_temp.jwt(2);
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(public.nebula_admin_access(), 'existing administrator authorization');
DO $$
DECLARE founder text := nullif(current_setting('nebula.rc1_enrolled_pilot'), '');
BEGIN
  IF founder IS NOT NULL THEN
    PERFORM pg_temp.denied(format('SELECT public.nebula_manage_pilot(%L,%L)', founder,'block'), 'configured founder cannot be blocked');
  END IF;
END;
$$;
RESET ROLE;
DELETE FROM nebula_private.pilot_founder WHERE singleton;
SET LOCAL ROLE authenticated;
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','block')$test$, 'no founder setup');
RESET ROLE;
-- Explicitly select the synthetic founder within this transaction.
SELECT nebula_private.enroll_pilot_founder('41000000-0000-4000-8000-000000000001');

SELECT pg_temp.denied($test$UPDATE auth.users SET deleted_at=now() WHERE id='41000000-0000-4000-8000-000000000001'$test$, 'founder soft deletion blocked at Auth');
SELECT pg_temp.denied($test$DELETE FROM auth.users WHERE id='41000000-0000-4000-8000-000000000001'$test$, 'founder physical deletion blocked at Auth');
SELECT pg_temp.denied($test$UPDATE auth.users SET banned_until=now()+interval '1 day' WHERE id='41000000-0000-4000-8000-000000000001'$test$, 'founder ban blocked at Auth');

SET LOCAL ROLE anon;
SELECT pg_temp.check_result((SELECT count(*) = 18 FROM public.academy_resources), 'visitor catalogue');
SELECT pg_temp.check_result((SELECT count(*) = 0 FROM public.regulation_feedback), 'private regulatory suggestions');
SELECT pg_temp.denied($test$SELECT public.nebula_pilot_accounts()$test$, 'visitor administrative access');
SELECT pg_temp.denied($test$SELECT public.nebula_request_pilot_recovery('RC1-SYNTHETIC-4')$test$, 'visitor recovery request');
RESET ROLE;

SELECT pg_temp.jwt(3);
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(NOT public.nebula_admin_access(), 'pilot does not have admin access');
UPDATE public.pilots SET bio = 'synthetic profile update' WHERE id = '43000000-0000-4000-8000-000000000003';
SELECT pg_temp.denied($test$UPDATE public.pilots SET role='admin' WHERE id='43000000-0000-4000-8000-000000000003'$test$, 'role protected');
SELECT pg_temp.denied($test$UPDATE public.pilots SET auth_user_id=NULL WHERE id='43000000-0000-4000-8000-000000000003'$test$, 'identity protected');
SELECT pg_temp.denied($test$UPDATE public.pilots SET xp_total=999, tier_sim='Onyx', retos_completados=60 WHERE id='43000000-0000-4000-8000-000000000003'$test$, 'progress protected');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000002','block')$test$, 'pilot managing account');
SELECT pg_temp.denied($test$SELECT public.nebula_pilot_recovery_queue()$test$, 'pilot cannot read recovery contacts');
SELECT pg_temp.denied($test$SELECT public.generate_pilot_claim_code('43000000-0000-4000-8000-000000000004')$test$, 'legacy direct generation unavailable');

-- Submit approved catalogue exercises under the supported pilot flow. The server
-- resolves XP and mode using the existing challenge data.
INSERT INTO public.submissions (pilot_id,challenge_id,temporada,modo,estado,video_entrega,xp_final)
SELECT '43000000-0000-4000-8000-000000000003', c.id, c.temporada, c.modo,
  'pendiente', 'https://example.invalid/rc1-exercise', 0
FROM (
  SELECT DISTINCT ON (modo) id, temporada, modo
  FROM public.challenges WHERE modo IN ('irl','sim') AND xp_base>0
  ORDER BY modo,xp_base,id
) c;
SELECT pg_temp.check_result((
  SELECT count(*)=2 AND bool_and(s.xp_final=round((c.xp_base+coalesce(c.bonus_xp,0))*
    CASE WHEN c.featured THEN 1.25 ELSE 1 END)::int)
  FROM public.submissions s JOIN public.challenges c ON c.id=s.challenge_id
  WHERE s.pilot_id='43000000-0000-4000-8000-000000000003'
), 'server assigns expected exercise XP in both modes');
WITH forbidden AS (
  UPDATE public.submissions SET estado='aprobado', xp_final=9000
  WHERE pilot_id='43000000-0000-4000-8000-000000000003' RETURNING id
)
SELECT pg_temp.check_result((SELECT count(*)=0 FROM forbidden), 'ordinary pilot cannot approve an exercise');
RESET ROLE;
SELECT pg_temp.jwt(2);
SET LOCAL ROLE authenticated;
UPDATE public.submissions SET estado='aprobado',bonus_execution=5,xp_final=xp_final+5
WHERE pilot_id='43000000-0000-4000-8000-000000000003';
RESET ROLE;
SELECT pg_temp.check_result((
  SELECT p.xp_total=irl.xp_final AND p.xp_sim=sim.xp_final
    AND p.retos_completados=1 AND p.retos_sim_completados=1
    AND p.tier_actual=(SELECT tier FROM public.ranks WHERE xp_min<=irl.xp_final ORDER BY xp_min DESC LIMIT 1)
    AND (p.xp_sim>=2000 OR p.tier_sim='Bronze')
  FROM public.pilots p
  JOIN public.submissions irl ON irl.pilot_id=p.id AND irl.modo='irl'
  JOIN public.submissions sim ON sim.pilot_id=p.id AND sim.modo='sim'
  WHERE p.id='43000000-0000-4000-8000-000000000003'
), 'approval recalculates XP, completed exercises and ranks');
SET LOCAL ROLE authenticated;
UPDATE public.submissions SET estado='rechazado',xp_final=0
WHERE pilot_id='43000000-0000-4000-8000-000000000003' AND modo='irl';
RESET ROLE;
SELECT pg_temp.check_result((
  SELECT xp_total=0 AND retos_completados=0 AND xp_sim>0 AND retos_sim_completados=1
  FROM public.pilots WHERE id='43000000-0000-4000-8000-000000000003'
), 'rejecting an exercise adjusts only its mode');
DELETE FROM public.submissions WHERE pilot_id='43000000-0000-4000-8000-000000000003';
UPDATE public.pilots SET xp_total=137 WHERE id='43000000-0000-4000-8000-000000000003';

SELECT pg_temp.jwt(3);
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(public.nebula_account_access(), 'ordinary pilot account remains active');
RESET ROLE;

SELECT pg_temp.jwt(2);
SET LOCAL ROLE authenticated;
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000001','block')$test$, 'founder block');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000001','suspend',now()+interval '1 day')$test$, 'founder suspension');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000001','demote')$test$, 'founder demotion');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000001','archive')$test$, 'founder archive');
SELECT pg_temp.denied($test$UPDATE public.pilots SET role='pilot' WHERE id='43000000-0000-4000-8000-000000000001'$test$, 'founder direct mutation');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','promote')$test$, 'only founder can promote');
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','suspend',now() + interval '1 hour');
RESET ROLE;

SELECT pg_temp.jwt(3);
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(NOT public.nebula_account_access(), 'suspended previous JWT denied');
SELECT pg_temp.denied($test$SELECT public.nebula_guard_data_request()$test$, 'suspended REST access');
SELECT pg_temp.check_result((SELECT count(*) = 0 FROM public.academy_resources), 'suspended RLS access');
RESET ROLE;
SELECT pg_temp.check_result(NOT EXISTS (SELECT FROM auth.sessions WHERE user_id='41000000-0000-4000-8000-000000000003'), 'sessions revoked');

SELECT pg_temp.jwt(2);
SET LOCAL ROLE authenticated;
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','reactivate');
RESET ROLE;
INSERT INTO auth.sessions (id, user_id) VALUES ('42000000-0000-4000-8000-000000000003', '41000000-0000-4000-8000-000000000003');
SELECT pg_temp.jwt(3);
SET LOCAL ROLE authenticated;
SELECT pg_temp.check_result(public.nebula_account_access(), 'reactivated fresh session');
RESET ROLE;

SELECT pg_temp.jwt(1);
SET LOCAL ROLE authenticated;
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000001','demote')$test$, 'founder cannot self-demote');
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','promote');
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','demote');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','archive')$test$, 'block required before archive', 'P0001');
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','block');
SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','archive');
SELECT pg_temp.denied($test$SELECT public.nebula_manage_pilot('43000000-0000-4000-8000-000000000003','reactivate')$test$, 'archive is terminal');
RESET ROLE;
SELECT pg_temp.check_result((SELECT xp_total = 137 FROM public.pilots WHERE id='43000000-0000-4000-8000-000000000003'), 'archive preserves history');

SELECT pg_temp.jwt(4);
SET LOCAL ROLE authenticated;
SELECT public.nebula_request_pilot_recovery('RC1-SYNTHETIC-4');
SELECT public.nebula_request_pilot_recovery('RC1-SYNTHETIC-4');
RESET ROLE;
SELECT pg_temp.jwt(5);
SET LOCAL ROLE authenticated;
SELECT public.nebula_request_pilot_recovery('RC1-SYNTHETIC-4');
RESET ROLE;
SELECT pg_temp.check_result((SELECT count(*) = 2 FROM nebula_private.pilot_recovery_requests WHERE pilot_id='43000000-0000-4000-8000-000000000004'), 'one open request per authenticated requester');

SELECT pg_temp.jwt(2);
SET LOCAL ROLE authenticated;
DO $$
DECLARE ticket text; req uuid;
BEGIN
  SELECT request_id INTO STRICT req FROM public.nebula_pilot_recovery_queue() WHERE contact_email='rc1-fixture-4@example.invalid';
  ticket := public.nebula_review_pilot_recovery(req,true);
  PERFORM set_config('nebula.rc1_test_code',ticket,true);
END;
$$;
RESET ROLE;
SELECT pg_temp.check_result((SELECT expires_at = created_at + interval '7 days' FROM nebula_private.pilot_claim_codes WHERE pilot_id='43000000-0000-4000-8000-000000000004'), 'exact seven days');
UPDATE nebula_private.pilot_claim_codes
SET created_at = now() - interval '8 days', expires_at = now() - interval '1 day'
WHERE pilot_id='43000000-0000-4000-8000-000000000004';
SELECT pg_temp.jwt(4);
SET LOCAL ROLE authenticated;
SELECT pg_temp.denied($test$SELECT public.redeem_pilot_claim_code(current_setting('nebula.rc1_test_code'))$test$, 'expired ticket cannot link a profile', 'P0001');
RESET ROLE;
UPDATE nebula_private.pilot_claim_codes SET created_at = now(), expires_at = now() + interval '7 days'
WHERE pilot_id='43000000-0000-4000-8000-000000000004';
SELECT pg_temp.jwt(5);
SET LOCAL ROLE authenticated;
SELECT pg_temp.denied($test$SELECT public.redeem_pilot_claim_code(current_setting('nebula.rc1_test_code'))$test$, 'code is bound to requester', 'P0001');
RESET ROLE;
SELECT pg_temp.jwt(4);
SET LOCAL ROLE authenticated;
SELECT public.redeem_pilot_claim_code(current_setting('nebula.rc1_test_code'));
SELECT pg_temp.denied($test$SELECT public.redeem_pilot_claim_code(current_setting('nebula.rc1_test_code'))$test$, 'code single use', 'P0001');
RESET ROLE;
SELECT pg_temp.check_result((SELECT auth_user_id='41000000-0000-4000-8000-000000000004' AND xp_total=137 FROM public.pilots WHERE id='43000000-0000-4000-8000-000000000004'), 'recovery links an existing pilot and preserves XP');
SELECT pg_temp.check_result((SELECT state='rejected' FROM nebula_private.pilot_recovery_requests WHERE requester='41000000-0000-4000-8000-000000000005'), 'competing request closed without linking');
SELECT pg_temp.check_result((SELECT count(*) = 8 FROM nebula_private.pilot_admin_audit WHERE target_id IN ('43000000-0000-4000-8000-000000000003','43000000-0000-4000-8000-000000000004')), 'successful changes audited');

SELECT 'RC1 pilot access and recovery checks passed';
ROLLBACK;
