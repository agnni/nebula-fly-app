-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Application baseline derived from approved LOCAL; install before signed RC1.
-- Managed auth/storage schemas and their data are provisioned by Supabase.

BEGIN;

SET LOCAL lock_timeout = '5s';

SET LOCAL search_path = '';

SET LOCAL check_function_bodies = false;

DO $$
BEGIN
  IF to_regnamespace('nebula_private') IS NOT NULL OR EXISTS (
    SELECT 1 FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
    WHERE n.nspname='public' AND c.relkind IN ('r','p','v','m','f')
  ) THEN
    RAISE EXCEPTION 'Nebula baseline requires an empty application schema';
  END IF;
  IF to_regclass('auth.users') IS NULL OR to_regclass('auth.sessions') IS NULL
     OR NOT EXISTS (SELECT FROM pg_publication WHERE pubname='supabase_realtime') THEN
    RAISE EXCEPTION 'Start managed Supabase Auth and Realtime before installing Nebula';
  END IF;
END;
$$;

-- SCHEMA: -.nebula_private

CREATE SCHEMA nebula_private;

-- FUNCTION: nebula_private.clean_vtx_details()

CREATE FUNCTION nebula_private.clean_vtx_details() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  SELECT coalesce(jsonb_object_agg(key,value),'{}'::jsonb) INTO NEW.vtx_details
  FROM jsonb_each(NEW.vtx_details) WHERE NEW.vtx_reservations ? key;
  RETURN NEW;
END;
$$;

-- FUNCTION: nebula_private.create_room()

CREATE FUNCTION nebula_private.create_room() RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    v_pilot uuid;
    v_name text;
    v_code text;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT id, nombre_piloto
    INTO v_pilot, v_name
    FROM public.pilots
    WHERE auth_user_id = auth.uid()
    AND activo IS TRUE;

    IF v_pilot IS NULL THEN
        RAISE EXCEPTION 'Active pilot required'
            USING ERRCODE = '42501';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended(v_pilot::text, 42)
    );

    IF (
        SELECT count(*)
        FROM public.spot_sessions
        WHERE owner_pilot_id = v_pilot
    ) >= 20 THEN
        RAISE EXCEPTION 'Room limit reached';
    END IF;

    v_code := upper(
        replace(gen_random_uuid()::text, '-', '')
    );

    INSERT INTO public.spot_sessions (
        room_code,
        owner_pilot_id,
        vtx_occupied,
        lap_board
    )
    VALUES (
        v_code,
        v_pilot,
        '[]'::jsonb,
        jsonb_build_array(
            jsonb_build_object(
                'id', v_pilot,
                'name', v_name,
                'laps', '[]'::jsonb
            )
        )
    );

    INSERT INTO nebula_private.room_members (
        room_code, pilot_id
    )
    VALUES (v_code, v_pilot);

    RETURN v_code;
END;
$$;

-- FUNCTION: nebula_private.is_admin()
CREATE OR REPLACE FUNCTION nebula_private.is_admin()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
    SELECT auth.uid() IS NOT NULL AND EXISTS (
        SELECT 1
        FROM public.pilots
        WHERE auth_user_id = auth.uid()
        AND role = 'admin'
    );
$function$;

-- FUNCTION: nebula_private.is_room_member(text)

CREATE FUNCTION nebula_private.is_room_member(p_room_code text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
    SELECT auth.uid() IS NOT NULL
    AND EXISTS (
        SELECT 1
        FROM nebula_private.room_members m
        JOIN public.pilots p ON p.id = m.pilot_id
        WHERE m.room_code = p_room_code
        AND p.auth_user_id = auth.uid()
        AND p.activo IS TRUE
    );
$$;

-- FUNCTION: nebula_private.join_room(text)

CREATE FUNCTION nebula_private.join_room(p_room_code text) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
DECLARE
    v_pilot uuid;
    v_name text;
    v_token text;
    v_code text;
    v_board jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT id, nombre_piloto
    INTO v_pilot, v_name
    FROM public.pilots
    WHERE auth_user_id = auth.uid()
    AND activo IS TRUE;

    IF v_pilot IS NULL THEN
        RAISE EXCEPTION 'Active pilot required'
            USING ERRCODE = '42501';
    END IF;

    v_token := upper(trim(p_room_code));

    IF v_token IS NULL
       OR v_token !~ '^[A-F0-9]{32}$' THEN
        RAISE EXCEPTION 'Invalid invitation code';
    END IF;

    SELECT room_code INTO v_code
    FROM nebula_private.room_invites
    WHERE token = v_token;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invitation unavailable';
    END IF;

    SELECT lap_board INTO v_board
    FROM public.spot_sessions
    WHERE room_code = v_code
    AND owner_pilot_id IS NOT NULL
    AND closed_at IS NULL
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Room unavailable';
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM nebula_private.room_invites
        WHERE room_code = v_code
        AND token = v_token
    ) THEN
        RAISE EXCEPTION 'Invitation expired';
    END IF;

    IF EXISTS (
        SELECT 1
        FROM nebula_private.room_members
        WHERE room_code = v_code
        AND pilot_id = v_pilot
    ) THEN
        RETURN v_code;
    END IF;

    IF (
        SELECT count(*)
        FROM nebula_private.room_members
        WHERE room_code = v_code
    ) >= 32
    OR jsonb_array_length(v_board) >= 64 THEN
        RAISE EXCEPTION 'Room is full';
    END IF;

    INSERT INTO nebula_private.room_members (
        room_code, pilot_id
    )
    VALUES (v_code, v_pilot);

    UPDATE public.spot_sessions
    SET lap_board = lap_board ||
        jsonb_build_array(
            jsonb_build_object(
                'id', v_pilot,
                'name', v_name,
                'laps', '[]'::jsonb
            )
        ),
        revision = revision + 1,
        updated_at = clock_timestamp()
    WHERE room_code = v_code;

    RETURN v_code;
END;
$_$;

-- FUNCTION: nebula_private.manage_room_invite(text, boolean)

CREATE FUNCTION nebula_private.manage_room_invite(p_room_code text, p_rotate boolean DEFAULT false) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    v_token text;
    v_code text;
BEGIN
    v_code := upper(trim(p_room_code));

    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    PERFORM 1
    FROM public.spot_sessions s
    JOIN public.pilots p
        ON p.id = s.owner_pilot_id
    WHERE s.room_code = v_code
    AND s.closed_at IS NULL
    AND p.auth_user_id = auth.uid()
    AND p.activo IS TRUE
    FOR UPDATE OF s;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Host permission required'
            USING ERRCODE = '42501';
    END IF;

    SELECT token INTO v_token
    FROM nebula_private.room_invites
    WHERE room_code = v_code;

    IF v_token IS NULL OR p_rotate IS TRUE THEN
        v_token := upper(
            replace(gen_random_uuid()::text, '-', '')
        );

        INSERT INTO nebula_private.room_invites (
            room_code, token
        )
        VALUES (v_code, v_token)
        ON CONFLICT (room_code)
        DO UPDATE SET
            token = excluded.token,
            created_at = now();
    END IF;

    RETURN v_token;
END;
$$;

-- FUNCTION: nebula_private.protect_pilot_fields()
CREATE OR REPLACE FUNCTION nebula_private.protect_pilot_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
BEGIN
    IF current_user IN ('anon', 'authenticated') THEN

        IF (to_jsonb(NEW) - ARRAY[
            'nombre_real', 'nombre_piloto', 'nombre_corto',
            'especialidad', 'drone_principal', 'foto_url',
            'instagram', 'ciudad', 'estilos_vuelo',
            'bio', 'gear_setup', 'youtube', 'tiktok',
            'facebook', 'website', 'tag_piloto', 'role'
        ]) IS DISTINCT FROM
        (to_jsonb(OLD) - ARRAY[
            'nombre_real', 'nombre_piloto', 'nombre_corto',
            'especialidad', 'drone_principal', 'foto_url',
            'instagram', 'ciudad', 'estilos_vuelo',
            'bio', 'gear_setup', 'youtube', 'tiktok',
            'facebook', 'website', 'tag_piloto', 'role'
        ]) THEN
            RAISE EXCEPTION 'Protected pilot fields'
            USING ERRCODE = '42501';
        END IF;

        IF NEW.role IS DISTINCT FROM OLD.role THEN
            IF NOT nebula_private.is_admin() THEN
                RAISE EXCEPTION 'Only admins can change roles'
                USING ERRCODE = '42501';
            END IF;
        END IF;

    END IF;

    RETURN NEW;
END;
$function$;

-- FUNCTION: nebula_private.protect_submission_fields()

CREATE FUNCTION nebula_private.protect_submission_fields() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE
    v_xp integer;
    v_modo text;
    v_temporada text;
BEGIN
    IF current_user NOT IN ('anon', 'authenticated') THEN
        RETURN NEW;
    END IF;

    IF nebula_private.is_admin() THEN
        RETURN NEW;
    END IF;

    IF TG_OP = 'UPDATE' THEN
        IF OLD.estado IS DISTINCT FROM 'rechazado'
        OR NEW.pilot_id IS DISTINCT FROM OLD.pilot_id
        OR NEW.challenge_id IS DISTINCT FROM OLD.challenge_id
        OR NEW.id IS DISTINCT FROM OLD.id THEN
            RAISE EXCEPTION 'Submission protected'
                USING ERRCODE = '42501';
        END IF;

        NEW.created_at := OLD.created_at;
    ELSE
        NEW.created_at := now();
    END IF;

    IF NEW.estado IS DISTINCT FROM 'pendiente' THEN
        RAISE EXCEPTION 'Invalid submission status'
            USING ERRCODE = '42501';
    END IF;

    SELECT
        ROUND(
            (COALESCE(c.xp_base, 0) + COALESCE(c.bonus_xp, 0))
            * CASE WHEN c.featured THEN 1.25 ELSE 1 END
        )::integer,
        c.modo,
        c.temporada
    INTO v_xp, v_modo, v_temporada
    FROM public.challenges c
    WHERE c.id = NEW.challenge_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Challenge not found';
    END IF;

    NEW.xp_final := v_xp;
    NEW.modo := v_modo;
    NEW.temporada := v_temporada;
    NEW.bonus_execution := 0;
    NEW.penalizacion := 0;
    NEW.score_limpieza := 0;
    NEW.score_flow := 0;
    NEW.score_precision := 0;
    NEW.observaciones := NULL;
    NEW.calificado_por := NULL;
    NEW.reviewed_at := NULL;

    RETURN NEW;
END;
$$;

-- FUNCTION: nebula_private.room_action(text, text, jsonb)

CREATE FUNCTION nebula_private.room_action(p_room_code text, p_action text, p_payload jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    v_pilot uuid;
    v_target uuid;
    v_request uuid;
    v_room public.spot_sessions%ROWTYPE;
    v_code text;
    v_host boolean;
    v_board jsonb;
    v_reservations jsonb;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT id INTO v_pilot
    FROM public.pilots
    WHERE auth_user_id = auth.uid()
    AND activo IS TRUE;

    IF v_pilot IS NULL THEN
        RAISE EXCEPTION 'Active pilot required'
            USING ERRCODE = '42501';
    END IF;

    v_code := upper(trim(p_room_code));

    SELECT * INTO v_room
    FROM public.spot_sessions
    WHERE room_code = v_code
    AND owner_pilot_id IS NOT NULL
    FOR UPDATE;

    IF NOT FOUND
        OR NOT nebula_private.is_room_member(v_code)
    THEN
        RAISE EXCEPTION 'Room unavailable'
            USING ERRCODE = '42501';
    END IF;

    v_host := v_room.owner_pilot_id = v_pilot;

    IF v_room.closed_at IS NOT NULL THEN
        IF p_action = 'close_room' AND v_host THEN
            RETURN to_jsonb(v_room);
        END IF;

        RAISE EXCEPTION 'Room is closed';
    END IF;

    IF p_action = 'close_room' THEN

        IF NOT v_host THEN
            RAISE EXCEPTION 'Host permission required'
                USING ERRCODE = '42501';
        END IF;

        DELETE FROM nebula_private.room_invites
        WHERE room_code = v_code;

        UPDATE public.spot_sessions
        SET closed_at = now(),
            vtx_occupied = '[]'::jsonb,
            vtx_reservations = '{}'::jsonb,
            revision = revision + 1,
            updated_at = clock_timestamp()
        WHERE room_code = v_code
        RETURNING * INTO v_room;

        RETURN to_jsonb(v_room);

    ELSIF p_action IN ('leave_room', 'kick_member') THEN

        IF p_action = 'leave_room' THEN
            v_target := v_pilot;
        ELSE
            IF NOT v_host THEN
                RAISE EXCEPTION 'Host permission required'
                    USING ERRCODE = '42501';
            END IF;

            v_target := (p_payload->>'pilot_id')::uuid;
        END IF;

        IF v_target IS NULL
            OR v_target = v_room.owner_pilot_id
        THEN
            RAISE EXCEPTION 'Host must close the room';
        END IF;

        DELETE FROM nebula_private.room_members
        WHERE room_code = v_code
        AND pilot_id = v_target;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Member not found';
        END IF;

        SELECT coalesce(
            jsonb_agg(item ORDER BY ordinality),
            '[]'::jsonb
        )
        INTO v_board
        FROM jsonb_array_elements(v_room.lap_board)
            WITH ORDINALITY AS r(item, ordinality)
        WHERE item->>'id' <> v_target::text;

        SELECT coalesce(
            jsonb_object_agg(key, value),
            '{}'::jsonb
        )
        INTO v_reservations
        FROM jsonb_each_text(v_room.vtx_reservations)
        WHERE value <> v_target::text;

        IF p_action = 'kick_member' THEN
            DELETE FROM nebula_private.room_invites
            WHERE room_code = v_code;
        END IF;

        UPDATE public.spot_sessions
        SET lap_board = v_board,
            vtx_reservations = v_reservations,
            vtx_occupied = (
                SELECT coalesce(
                    jsonb_agg(channel ORDER BY channel),
                    '[]'::jsonb
                )
                FROM jsonb_object_keys(v_reservations)
                    AS t(channel)
            ),
            revision = revision + 1,
            updated_at = clock_timestamp()
        WHERE room_code = v_code
        RETURNING * INTO v_room;

        RETURN jsonb_build_object(
            'success', true,
            'revision', v_room.revision
        );

    ELSIF p_action = 'record_lap' THEN

        v_request := (p_payload->>'request_id')::uuid;

        IF v_request IS NULL THEN
            RAISE EXCEPTION 'Lap request ID required';
        END IF;

        INSERT INTO nebula_private.room_lap_requests (
            room_code, pilot_id, request_id
        )
        VALUES (v_code, v_pilot, v_request)
        ON CONFLICT DO NOTHING;

        IF NOT FOUND THEN
            RETURN to_jsonb(v_room);
        END IF;

    END IF;

    RETURN nebula_private.room_action_core(
        v_code, p_action, p_payload
    );
END;
$$;

-- FUNCTION: nebula_private.room_action_core(text, text, jsonb)

CREATE FUNCTION nebula_private.room_action_core(p_room_code text, p_action text, p_payload jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
DECLARE
    v_pilot uuid;
    v_room public.spot_sessions%ROWTYPE;
    v_code text;
    v_host boolean;
    v_channel text;
    v_target text;
    v_name text;
    v_ms bigint;
    v_board jsonb;
    v_reservations jsonb;
    v_index integer;
    v_rf jsonb;
    v_center numeric;
    v_width numeric;
BEGIN
    IF auth.uid() IS NULL THEN
        RAISE EXCEPTION 'Authentication required'
            USING ERRCODE = '42501';
    END IF;

    SELECT id INTO v_pilot
    FROM public.pilots
    WHERE auth_user_id = auth.uid()
    AND activo IS TRUE;

    IF v_pilot IS NULL THEN
        RAISE EXCEPTION 'Active pilot required'
            USING ERRCODE = '42501';
    END IF;

    v_code := upper(trim(p_room_code));

    IF v_code IS NULL
       OR v_code !~ '^[A-F0-9]{32}$' THEN
        RAISE EXCEPTION 'Invalid room code';
    END IF;

    SELECT * INTO v_room
    FROM public.spot_sessions
    WHERE room_code = v_code
    AND owner_pilot_id IS NOT NULL
    FOR UPDATE;

    IF NOT FOUND
       OR NOT nebula_private.is_room_member(v_code) THEN
        RAISE EXCEPTION 'Room unavailable'
            USING ERRCODE = '42501';
    END IF;

    IF v_room.closed_at IS NOT NULL THEN RAISE EXCEPTION 'Room is closed'; END IF;
    v_host := v_room.owner_pilot_id = v_pilot;
    v_board := v_room.lap_board;
    v_reservations := v_room.vtx_reservations;

    v_rf := v_room.vtx_details;
    CASE p_action
    WHEN 'reserve_rf' THEN
        v_channel := p_payload->>'id';
        IF v_channel IS NULL OR v_channel !~ '^[A-Z0-9_\.-]{1,100}$' THEN
            RAISE EXCEPTION 'Invalid reservation ID';
        END IF;
        IF p_payload->>'system' IS NULL OR p_payload->>'system' NOT IN ('analog','dji','walksnail','hdzero','custom') OR
           coalesce(char_length(p_payload->>'label'),0) NOT BETWEEN 1 AND 100 OR
           coalesce(char_length(p_payload->>'power'),0) NOT BETWEEN 1 AND 30 THEN
            RAISE EXCEPTION 'Invalid RF metadata';
        END IF;
        IF coalesce(jsonb_typeof(p_payload->'centerMHz'),'missing') NOT IN ('number','null') OR
           coalesce(jsonb_typeof(p_payload->'bandwidthMHz'),'missing') NOT IN ('number','null') THEN
            RAISE EXCEPTION 'Invalid RF values';
        END IF;
        v_center := (p_payload->>'centerMHz')::numeric;
        v_width := (p_payload->>'bandwidthMHz')::numeric;
        IF v_center NOT BETWEEN 5000 AND 6000 OR v_width NOT BETWEEN 1 AND 100 THEN
            RAISE EXCEPTION 'RF values out of range';
        END IF;
        IF v_reservations ? v_channel AND v_reservations->>v_channel <> v_pilot::text THEN
            RAISE EXCEPTION 'Channel already reserved';
        END IF;
        IF NOT (v_reservations ? v_channel) AND (SELECT count(*) FROM jsonb_object_keys(v_reservations)) >= 64 THEN
            RAISE EXCEPTION 'Reservation limit reached';
        END IF;
        v_reservations := v_reservations || jsonb_build_object(v_channel,v_pilot::text);
        v_rf := v_rf || jsonb_build_object(v_channel,jsonb_build_object('id',v_channel,'system',p_payload->>'system','label',p_payload->>'label','centerMHz',v_center,'bandwidthMHz',v_width,'power',p_payload->>'power'));
    WHEN 'release_rf' THEN
        v_channel := p_payload->>'id';
        IF v_channel IS NULL OR NOT (v_reservations ? v_channel) THEN RAISE EXCEPTION 'Reservation not found'; END IF;
        IF NOT v_host AND v_reservations->>v_channel <> v_pilot::text THEN RAISE EXCEPTION 'Cannot release foreign reservation' USING ERRCODE = '42501'; END IF;
        v_reservations := v_reservations - v_channel;
        v_rf := v_rf - v_channel;


    WHEN 'reserve_vtx' THEN
        v_channel := upper(trim(p_payload->>'channel'));

        IF v_channel IS NULL
           OR v_channel !~ '^[ABEFRL][1-8]$' THEN
            RAISE EXCEPTION 'Invalid VTX channel';
        END IF;

        IF v_reservations ? v_channel
           AND v_reservations->>v_channel <> v_pilot::text THEN
            RAISE EXCEPTION 'Channel already reserved';
        END IF;

        v_reservations := v_reservations ||
            jsonb_build_object(v_channel, v_pilot::text);

    WHEN 'release_vtx' THEN
        v_channel := upper(trim(p_payload->>'channel'));

        IF v_channel IS NULL
           OR v_channel !~ '^[ABEFRL][1-8]$' THEN
            RAISE EXCEPTION 'Invalid VTX channel';
        END IF;

        IF v_reservations ? v_channel
           AND NOT v_host
           AND v_reservations->>v_channel <> v_pilot::text THEN
            RAISE EXCEPTION 'Cannot release foreign reservation'
                USING ERRCODE = '42501';
        END IF;

        v_reservations := v_reservations - v_channel;
        v_rf := v_rf - v_channel;

    WHEN 'add_guest' THEN
        v_name := trim(p_payload->>'name');

        IF v_name IS NULL
           OR char_length(v_name) NOT BETWEEN 1 AND 60 THEN
            RAISE EXCEPTION 'Invalid guest name';
        END IF;

        IF jsonb_array_length(v_board) >= 64 THEN
            RAISE EXCEPTION 'Leaderboard limit reached';
        END IF;

        v_board := v_board || jsonb_build_array(
            jsonb_build_object(
                'id', gen_random_uuid()::text,
                'name', v_name,
                'guest', true,
                'laps', '[]'::jsonb
            )
        );

    WHEN 'record_lap' THEN
        v_target := p_payload->>'racer_id';

        IF p_payload->>'duration_ms' IS NULL
           OR p_payload->>'duration_ms' !~ '^[0-9]{1,8}$' THEN
            RAISE EXCEPTION 'Invalid lap duration';
        END IF;

        v_ms := (p_payload->>'duration_ms')::bigint;

        IF v_ms NOT BETWEEN 100 AND 3600000 THEN
            RAISE EXCEPTION 'Lap duration out of range';
        END IF;

        SELECT (ordinality - 1)::integer
        INTO v_index
        FROM jsonb_array_elements(v_board)
             WITH ORDINALITY AS r(item, ordinality)
        WHERE item->>'id' = v_target
        LIMIT 1;

        IF v_index IS NULL THEN
            RAISE EXCEPTION 'Racer not found';
        END IF;

        IF jsonb_array_length(
            v_board->v_index->'laps'
        ) >= 250 THEN
            RAISE EXCEPTION 'Lap limit reached';
        END IF;

        v_board := jsonb_set(
            v_board,
            ARRAY[v_index::text, 'laps'],
            (v_board->v_index->'laps') ||
                jsonb_build_array(v_ms)
        );

    WHEN 'remove_racer' THEN
        IF NOT v_host THEN
            RAISE EXCEPTION 'Host permission required'
                USING ERRCODE = '42501';
        END IF;

        v_target := p_payload->>'racer_id';

        IF v_target IS NULL THEN
            RAISE EXCEPTION 'Invalid racer';
        END IF;

        IF EXISTS (
            SELECT 1
            FROM nebula_private.room_members
            WHERE room_code = v_code
            AND pilot_id::text = v_target
        ) THEN
            RAISE EXCEPTION 'Cannot remove registered member';
        END IF;

        SELECT coalesce(jsonb_agg(item ORDER BY ordinality),
            '[]'::jsonb)
        INTO v_board
        FROM jsonb_array_elements(v_board)
             WITH ORDINALITY AS r(item, ordinality)
        WHERE item->>'id' <> v_target;

    WHEN 'clear_laps' THEN
        IF NOT v_host THEN
            RAISE EXCEPTION 'Host permission required'
                USING ERRCODE = '42501';
        END IF;

        SELECT coalesce(
            jsonb_agg(
                jsonb_set(item, '{laps}', '[]'::jsonb)
                ORDER BY ordinality
            ),
            '[]'::jsonb
        )
        INTO v_board
        FROM jsonb_array_elements(v_board)
             WITH ORDINALITY AS r(item, ordinality);

    ELSE
        RAISE EXCEPTION 'Unsupported room action';

    END CASE;

    UPDATE public.spot_sessions
    SET lap_board = v_board,
        vtx_reservations = v_reservations,
        vtx_details = v_rf,
        vtx_occupied = (
            SELECT coalesce(
                jsonb_agg(channel ORDER BY channel),
                '[]'::jsonb
            )
            FROM jsonb_object_keys(v_reservations) AS t(channel)
        ),
        revision = revision + 1,
        updated_at = clock_timestamp()
    WHERE room_code = v_code
    RETURNING * INTO v_room;

    RETURN to_jsonb(v_room);
END;
$_$;

-- FUNCTION: nebula_private.touch_academy_resource()

CREATE FUNCTION nebula_private.touch_academy_resource() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
    NEW.updated_at := now();
    RETURN NEW;
END;
$$;

-- FUNCTION: public.claim_or_create_pilot(text, text, text, text, text)

CREATE FUNCTION public.claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    v_user uuid := auth.uid();
    v_legacy_id text;
BEGIN
    IF v_user IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    IF p_legacy_id IS NOT NULL
    AND p_legacy_id <> 'NEW' THEN
        RAISE EXCEPTION 'Recovery code required';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended(v_user::text, 0)
    );

    IF EXISTS (
        SELECT 1 FROM public.pilots
        WHERE auth_user_id = v_user
    ) THEN
        RETURN;
    END IF;

    IF p_nombre_piloto IS NULL
    OR length(trim(p_nombre_piloto)) NOT BETWEEN 1 AND 80 THEN
        RAISE EXCEPTION 'Invalid pilot name';
    END IF;

    v_legacy_id := 'P-' || gen_random_uuid()::text;

    INSERT INTO public.pilots (
        legacy_id,
        auth_user_id,
        nombre_real,
        nombre_piloto,
        nombre_corto,
        role,
        tier_actual,
        xp_total,
        retos_completados,
        retos_fallados,
        status,
        especialidad,
        drone_principal,
        instagram,
        activo
    )
    VALUES (
        v_legacy_id,
        v_user,
        trim(p_nombre_piloto),
        trim(p_nombre_piloto),
        trim(p_nombre_piloto),
        'pilot',
        'D',
        0,
        0,
        0,
        'Rookie',
        coalesce(nullif(trim(p_especialidad), ''),
                 'Freestyle & Cinematic'),
        coalesce(nullif(trim(p_drone_principal), ''),
                 '5" FPV'),
        nullif(trim(p_instagram), ''),
        true
    );
END;
$$;

-- FUNCTION: public.compute_nebula_tier(integer)

CREATE FUNCTION public.compute_nebula_tier(p_xp integer) RETURNS text
    LANGUAGE plpgsql IMMUTABLE
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
BEGIN
  IF p_xp >= 50000 THEN RETURN 'SS';   -- Onyx
  ELSIF p_xp >= 28000 THEN RETURN 'S'; -- Diamond
  ELSIF p_xp >= 14000 THEN RETURN 'A'; -- Platinum
  ELSIF p_xp >= 6000 THEN RETURN 'B';  -- Gold
  ELSIF p_xp >= 2000 THEN RETURN 'C';  -- Silver
  ELSE RETURN 'D';                     -- Bronze
  END IF;
END;
$$;

-- FUNCTION: public.generate_pilot_claim_code(uuid)

CREATE FUNCTION public.generate_pilot_claim_code(p_pilot_id uuid) RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
    v_code text;
BEGIN
    IF NOT nebula_private.is_admin() THEN
        RAISE EXCEPTION 'Unauthorized'
        USING ERRCODE = '42501';
    END IF;

    PERFORM 1
    FROM public.pilots
    WHERE id = p_pilot_id
    AND auth_user_id IS NULL
    AND role = 'pilot'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pilot unavailable';
    END IF;

    v_code := replace(gen_random_uuid()::text, '-', '')
           || replace(gen_random_uuid()::text, '-', '');

    INSERT INTO nebula_private.pilot_claim_codes (
        pilot_id, code_hash, expires_at
    )
    VALUES (
        p_pilot_id,
        encode(sha256(convert_to(v_code, 'UTF8')), 'hex'),
        now() + interval '7 days'
    )
    ON CONFLICT (pilot_id)
    DO UPDATE SET
        code_hash = EXCLUDED.code_hash,
        created_at = now(),
        expires_at = EXCLUDED.expires_at,
        used_at = NULL,
        used_by = NULL;

    RETURN v_code;
END;
$$;

-- FUNCTION: public.handle_new_user()

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
BEGIN
  INSERT INTO public.pilots (auth_user_id, nombre_piloto, nombre_corto, foto_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'nombre_piloto', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'nombre_piloto', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'avatar_url', '')
  );
  RETURN NEW;
END;
$$;

-- FUNCTION: public.handle_submission_approval()

CREATE FUNCTION public.handle_submission_approval() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
DECLARE
  v_new_xp INTEGER;
  v_new_tier TEXT;
BEGIN
  IF NEW.estado = 'aprobado' AND (OLD.estado IS DISTINCT FROM 'aprobado') THEN
    UPDATE public.pilots
    SET
      xp_total = xp_total + COALESCE(NEW.xp_final, 0),
      retos_completados = retos_completados + 1
    WHERE id = NEW.pilot_id
    RETURNING xp_total INTO v_new_xp;

    SELECT tier INTO v_new_tier
    FROM public.ranks
    WHERE v_new_xp >= xp_min AND v_new_xp <= xp_max
    LIMIT 1;

    IF v_new_tier IS NOT NULL THEN
      UPDATE public.pilots
      SET tier_actual = v_new_tier
      WHERE id = NEW.pilot_id;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

-- FUNCTION: public.nebula_create_room()

CREATE FUNCTION public.nebula_create_room() RETURNS text
    LANGUAGE sql
    SET search_path TO ''
    AS $$
    SELECT nebula_private.create_room();
$$;

-- FUNCTION: public.nebula_join_room(text)

CREATE FUNCTION public.nebula_join_room(p_room_code text) RETURNS text
    LANGUAGE sql
    SET search_path TO ''
    AS $$
    SELECT nebula_private.join_room(p_room_code);
$$;

-- FUNCTION: public.nebula_room_action(text, text, jsonb)

CREATE FUNCTION public.nebula_room_action(p_room_code text, p_action text, p_payload jsonb DEFAULT '{}'::jsonb) RETURNS jsonb
    LANGUAGE sql
    SET search_path TO ''
    AS $$
    SELECT nebula_private.room_action(
        p_room_code, p_action, p_payload
    );
$$;

-- FUNCTION: public.nebula_room_invite(text, boolean)

CREATE FUNCTION public.nebula_room_invite(p_room_code text, p_rotate boolean DEFAULT false) RETURNS text
    LANGUAGE sql
    SET search_path TO ''
    AS $$
    SELECT nebula_private.manage_room_invite(
        p_room_code, p_rotate
    );
$$;

-- FUNCTION: public.recalc_pilot_stats(uuid)
CREATE OR REPLACE FUNCTION public.recalc_pilot_stats(p_target_pilot_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'public', 'pg_temp'
AS $function$
DECLARE
  v_xp_irl integer := 0;
  v_cnt_irl integer := 0;
  v_xp_sim integer := 0;
  v_cnt_sim integer := 0;
  v_tier_sim text := 'Bronze';
  v_valid_tier text;
  v_pk_col text;
BEGIN
  IF p_target_pilot_id IS NULL THEN
    RETURN;
  END IF;

  SELECT
    COALESCE(SUM(CASE WHEN COALESCE(c.modo, s.modo, 'irl') = 'irl' THEN COALESCE(s.xp_final, c.xp_base, 0) ELSE 0 END), 0),
    COALESCE(COUNT(*) FILTER (WHERE COALESCE(c.modo, s.modo, 'irl') = 'irl'), 0),
    COALESCE(SUM(CASE WHEN COALESCE(c.modo, s.modo, 'irl') = 'sim' THEN COALESCE(s.xp_final, c.xp_base, 0) ELSE 0 END), 0),
    COALESCE(COUNT(*) FILTER (WHERE COALESCE(c.modo, s.modo, 'irl') = 'sim'), 0)
  INTO v_xp_irl, v_cnt_irl, v_xp_sim, v_cnt_sim
  FROM public.submissions s
  LEFT JOIN public.challenges c ON c.id = s.challenge_id
  WHERE s.pilot_id = p_target_pilot_id
    AND s.estado = 'aprobado';

  v_tier_sim := CASE
    WHEN v_xp_sim >= 50000 THEN 'Onyx'
    WHEN v_xp_sim >= 28000 THEN 'Diamond'
    WHEN v_xp_sim >= 14000 THEN 'Platinum'
    WHEN v_xp_sim >= 6000  THEN 'Gold'
    WHEN v_xp_sim >= 2000  THEN 'Silver'
    ELSE 'Bronze'
  END;

  -- Detectar dinámicamente la columna referenciada en public.ranks para tier_actual
  SELECT kcu.column_name INTO v_pk_col
  FROM information_schema.table_constraints tc
  JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
   AND tc.table_schema = kcu.table_schema
  WHERE tc.table_schema = 'public'
    AND tc.table_name = 'ranks'
    AND tc.constraint_type IN ('PRIMARY KEY', 'UNIQUE')
  LIMIT 1;

  IF v_pk_col IS NOT NULL THEN
    EXECUTE format(
      'SELECT %I::text FROM public.ranks WHERE %I::text ILIKE $1 LIMIT 1',
      v_pk_col, v_pk_col
    ) INTO v_valid_tier
    USING '%' || CASE
      WHEN v_xp_irl >= 50000 THEN 'Onyx'
      WHEN v_xp_irl >= 28000 THEN 'Diamond'
      WHEN v_xp_irl >= 14000 THEN 'Platinum'
      WHEN v_xp_irl >= 6000  THEN 'Gold'
      WHEN v_xp_irl >= 2000  THEN 'Silver'
      ELSE 'Bronze'
    END || '%';
  END IF;

  UPDATE public.pilots
  SET
    xp_total = v_xp_irl,
    retos_completados = v_cnt_irl,
    tier_actual = COALESCE(v_valid_tier, tier_actual),
    xp_sim = v_xp_sim,
    retos_sim_completados = v_cnt_sim,
    tier_sim = v_tier_sim
  WHERE id = p_target_pilot_id;
END;
$function$;

-- FUNCTION: public.recalculate_all_pilots_xp()

CREATE FUNCTION public.recalculate_all_pilots_xp() RETURNS void
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
BEGIN
  -- Sincronizar xp_final en cada submission aprobada con el valor vigente del reto
  UPDATE public.submissions s
  SET
    modo = c.modo,
    xp_final = CASE
      WHEN c.featured THEN ROUND((c.xp_base + COALESCE(c.bonus_xp, 0)) * 1.25)::INTEGER
      ELSE (c.xp_base + COALESCE(c.bonus_xp, 0))
    END
  FROM public.challenges c
  WHERE c.id = s.challenge_id
    AND s.estado = 'aprobado';

  -- Actualizar totales exactos en pilots
  UPDATE public.pilots p
  SET
    xp_total = COALESCE((
      SELECT SUM(
        CASE
          WHEN c.featured THEN ROUND((c.xp_base + COALESCE(c.bonus_xp, 0)) * 1.25)::INTEGER
          ELSE (c.xp_base + COALESCE(c.bonus_xp, 0))
        END
      )
      FROM public.submissions s
      JOIN public.challenges c ON c.id = s.challenge_id
      WHERE s.pilot_id = p.id
        AND s.estado = 'aprobado'
        AND c.modo = 'irl'
    ), 0),
    retos_completados = COALESCE((
      SELECT COUNT(*)
      FROM public.submissions s
      JOIN public.challenges c ON c.id = s.challenge_id
      WHERE s.pilot_id = p.id
        AND s.estado = 'aprobado'
        AND c.modo = 'irl'
    ), 0),
    xp_sim = COALESCE((
      SELECT SUM(
        CASE
          WHEN c.featured THEN ROUND((c.xp_base + COALESCE(c.bonus_xp, 0)) * 1.25)::INTEGER
          ELSE (c.xp_base + COALESCE(c.bonus_xp, 0))
        END
      )
      FROM public.submissions s
      JOIN public.challenges c ON c.id = s.challenge_id
      WHERE s.pilot_id = p.id
        AND s.estado = 'aprobado'
        AND c.modo = 'sim'
    ), 0),
    retos_sim_completados = COALESCE((
      SELECT COUNT(*)
      FROM public.submissions s
      JOIN public.challenges c ON c.id = s.challenge_id
      WHERE s.pilot_id = p.id
        AND s.estado = 'aprobado'
        AND c.modo = 'sim'
    ), 0);

  UPDATE public.pilots
  SET
    tier_actual = public.compute_nebula_tier(xp_total),
    tier_sim = public.compute_nebula_tier(xp_sim);
END;
$$;

-- FUNCTION: public.recalculate_pilot_stats()

CREATE FUNCTION public.recalculate_pilot_stats() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
DECLARE
  target_pilot UUID;
  v_xp INTEGER;
  v_comp INTEGER;
  v_fail INTEGER;
  v_flow NUMERIC(5,2);
  v_prec NUMERIC(5,2);
  v_tier TEXT;
BEGIN
  target_pilot := COALESCE(NEW.pilot_id, OLD.pilot_id);

  SELECT
    COALESCE(SUM(CASE WHEN estado IN ('aprobado', 'fallido') THEN xp_final ELSE 0 END), 0),
    COUNT(*) FILTER (WHERE estado = 'aprobado'),
    COUNT(*) FILTER (WHERE estado = 'fallido'),
    COALESCE(AVG(score_flow) FILTER (WHERE estado = 'aprobado' AND score_flow > 0), 0),
    COALESCE(AVG(score_precision) FILTER (WHERE estado = 'aprobado' AND score_precision > 0), 0)
  INTO v_xp, v_comp, v_fail, v_flow, v_prec
  FROM public.submissions
  WHERE pilot_id = target_pilot;

  v_xp := GREATEST(v_xp, 0);

  SELECT tier INTO v_tier
  FROM public.ranks
  WHERE v_xp >= xp_min AND v_xp <= xp_max
  ORDER BY xp_min DESC
  LIMIT 1;

  UPDATE public.pilots
  SET
    xp_total = v_xp,
    retos_completados = v_comp,
    retos_fallados = v_fail,
    promedio_flow = v_flow,
    promedio_precision = v_prec,
    tier_actual = COALESCE(v_tier, 'D')
  WHERE id = target_pilot;

  RETURN NEW;
END;
$$;

-- FUNCTION: public.redeem_pilot_claim_code(text)
CREATE OR REPLACE FUNCTION public.redeem_pilot_claim_code(p_code text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user uuid := auth.uid();
    v_pilot uuid;
    v_hash text;
BEGIN
    IF v_user IS NULL THEN
        RAISE EXCEPTION 'Authentication required';
    END IF;

    PERFORM pg_advisory_xact_lock(
        hashtextextended(v_user::text, 0)
    );

    IF EXISTS (
        SELECT 1 FROM public.pilots
        WHERE auth_user_id = v_user
    ) THEN
        RAISE EXCEPTION 'Account already linked';
    END IF;

    IF p_code IS NULL OR length(trim(p_code)) <> 64 THEN
        RAISE EXCEPTION 'Invalid or expired code';
    END IF;

    v_hash := encode(
        sha256(convert_to(lower(trim(p_code)), 'UTF8')),
        'hex'
    );

    SELECT pilot_id INTO v_pilot
    FROM nebula_private.pilot_claim_codes
    WHERE code_hash = v_hash
    AND used_at IS NULL
    AND expires_at > now();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid or expired code';
    END IF;

    UPDATE public.pilots
    SET auth_user_id = v_user
    WHERE id = v_pilot
    AND auth_user_id IS NULL
    AND role = 'pilot';

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Pilot unavailable';
    END IF;

    UPDATE nebula_private.pilot_claim_codes
    SET used_at = now(),
        used_by = v_user
    WHERE pilot_id = v_pilot
    AND code_hash = v_hash
    AND used_at IS NULL
    AND expires_at > now();

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid or expired code';
    END IF;
END;
$function$;

-- FUNCTION: public.toggle_post_like(uuid, uuid)

CREATE FUNCTION public.toggle_post_like(p_post_id uuid, p_pilot_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
BEGIN
    IF auth.uid() IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.pilots p
        WHERE p.id = p_pilot_id
        AND p.auth_user_id = auth.uid()
    ) THEN
        RAISE EXCEPTION 'Unauthorized pilot'
        USING ERRCODE = '42501';
    END IF;

    PERFORM 1
    FROM public.cinematic_posts
    WHERE id = p_post_id
    AND estado = 'aprobado'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Post unavailable';
    END IF;

    DELETE FROM public.post_likes
    WHERE post_id = p_post_id
    AND pilot_id = p_pilot_id;

    IF NOT FOUND THEN
        INSERT INTO public.post_likes (
            post_id, pilot_id
        )
        VALUES (
            p_post_id, p_pilot_id
        );
    END IF;

    UPDATE public.cinematic_posts
    SET likes_count = (
        SELECT count(*)::integer
        FROM public.post_likes
        WHERE post_id = p_post_id
    )
    WHERE id = p_post_id;
END;
$$;

-- FUNCTION: public.trg_sync_pilot_on_submission()

CREATE FUNCTION public.trg_sync_pilot_on_submission() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    PERFORM public.recalc_pilot_stats(OLD.pilot_id);
    RETURN OLD;
  ELSE
    PERFORM public.recalc_pilot_stats(NEW.pilot_id);
    RETURN NEW;
  END IF;
END;
$$;

-- FUNCTION: public.trg_sync_pilot_xp()

CREATE FUNCTION public.trg_sync_pilot_xp() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
BEGIN
  PERFORM public.recalculate_all_pilots_xp();
  RETURN NULL;
END;
$$;

-- FUNCTION: public.trg_sync_submissions_on_challenge_edit()

CREATE FUNCTION public.trg_sync_submissions_on_challenge_edit() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog', 'public', 'pg_temp'
    AS $$
DECLARE
  v_new_xp integer;
  v_pilot RECORD;
BEGIN
  v_new_xp := COALESCE(NEW.xp_base, 0) + COALESCE(NEW.bonus_xp, 0);
  IF COALESCE(NEW.featured, false) THEN
    v_new_xp := ROUND(v_new_xp * 1.25);
  END IF;

  UPDATE public.submissions
  SET xp_final = v_new_xp + COALESCE(bonus_execution, 0)
  WHERE challenge_id = NEW.id
    AND estado = 'aprobado';

  FOR v_pilot IN (
    SELECT DISTINCT pilot_id FROM public.submissions WHERE challenge_id = NEW.id
  ) LOOP
    PERFORM public.recalc_pilot_stats(v_pilot.pilot_id);
  END LOOP;

  RETURN NEW;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

-- TABLE: nebula_private.pilot_claim_codes

CREATE TABLE nebula_private.pilot_claim_codes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    pilot_id uuid NOT NULL,
    code_hash text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    used_at timestamp with time zone,
    used_by uuid,
    CONSTRAINT valid_expiration CHECK ((expires_at > created_at))
);

-- TABLE: nebula_private.room_invites

CREATE TABLE nebula_private.room_invites (
    room_code text NOT NULL,
    token text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- TABLE: nebula_private.room_lap_requests

CREATE TABLE nebula_private.room_lap_requests (
    room_code text NOT NULL,
    pilot_id uuid NOT NULL,
    request_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- TABLE: nebula_private.room_members

CREATE TABLE nebula_private.room_members (
    room_code text NOT NULL,
    pilot_id uuid NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL
);

-- TABLE: public.academy_resources

CREATE TABLE public.academy_resources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    resource_type text NOT NULL,
    title text NOT NULL,
    subtitle text DEFAULT ''::text NOT NULL,
    description text DEFAULT ''::text NOT NULL,
    category text DEFAULT ''::text NOT NULL,
    platform text DEFAULT ''::text NOT NULL,
    badge text DEFAULT ''::text NOT NULL,
    accent_color text DEFAULT 'emerald'::text NOT NULL,
    external_url text NOT NULL,
    cover_url text,
    cover_path text,
    sort_order integer DEFAULT 0 NOT NULL,
    is_published boolean DEFAULT false NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    short_code text DEFAULT ''::text NOT NULL,
    icon_type text DEFAULT 'fc'::text NOT NULL,
    show_technical boolean DEFAULT true NOT NULL,
    CONSTRAINT academy_resources_cover_url_check CHECK (((cover_url IS NULL) OR (cover_url ~ '^https://[^[:space:]]+$'::text))),
    CONSTRAINT academy_resources_external_url_check CHECK ((external_url ~ '^https://[^[:space:]]+$'::text)),
    CONSTRAINT academy_resources_icon_type_check CHECK ((icon_type = ANY (ARRAY['fc'::text, 'radio'::text, 'vtx'::text, 'gps'::text, 'esc'::text, 'tool'::text, 'sim'::text, 'none'::text]))),
    CONSTRAINT academy_resources_resource_type_check CHECK ((resource_type = ANY (ARRAY['configurator'::text, 'simulator'::text]))),
    CONSTRAINT academy_resources_short_code_check CHECK ((char_length(short_code) <= 40)),
    CONSTRAINT academy_resources_sort_order_check CHECK ((sort_order >= 0)),
    CONSTRAINT academy_resources_title_check CHECK (((char_length(title) >= 1) AND (char_length(title) <= 150)))
);

-- TABLE: public.challenges

CREATE TABLE public.challenges (
    id text NOT NULL,
    temporada text DEFAULT 'Season 1'::text NOT NULL,
    nivel text NOT NULL,
    tier_objetivo text,
    truco text NOT NULL,
    descripcion text,
    video_referencia text,
    dificultad text,
    tipo text,
    xp_base integer DEFAULT 0 NOT NULL,
    bonus_xp integer DEFAULT 0 NOT NULL,
    estado text DEFAULT 'Activo'::text,
    reglas text,
    entrega text,
    criterios text,
    hashtag text DEFAULT '#nebulaflyfpv'::text,
    drive_entrega text,
    estado_publico text DEFAULT 'Activo'::text,
    xp_superior integer DEFAULT 0,
    penalizacion_fallo integer DEFAULT 0,
    streak_bonus integer DEFAULT 0,
    permitido_desde text,
    permitido_hasta text,
    spotlight boolean DEFAULT false,
    featured boolean DEFAULT false,
    boss_challenge boolean DEFAULT false,
    dificultad_visual text,
    modo text DEFAULT 'irl'::text NOT NULL,
    CONSTRAINT challenges_modo_check CHECK ((modo = ANY (ARRAY['irl'::text, 'sim'::text])))
);

-- TABLE: public.cinematic_posts

CREATE TABLE public.cinematic_posts (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    pilot_id uuid NOT NULL,
    titulo text NOT NULL,
    descripcion text,
    video_url text NOT NULL,
    thumbnail_url text,
    categoria text DEFAULT 'Freestyle Flow'::text,
    drone_usado text,
    camara_usada text,
    ubicacion text,
    likes_count integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    spot_nombre text,
    tipo_seccion text DEFAULT 'cinematic'::text,
    estado text DEFAULT 'pendiente'::text
);

-- TABLE: public.pilots

CREATE TABLE public.pilots (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    auth_user_id uuid,
    legacy_id text,
    nombre_real text,
    nombre_piloto text NOT NULL,
    nombre_corto text,
    role text DEFAULT 'pilot'::text NOT NULL,
    tier_actual text DEFAULT 'D'::text NOT NULL,
    xp_total integer DEFAULT 0 NOT NULL,
    retos_completados integer DEFAULT 0 NOT NULL,
    retos_fallados integer DEFAULT 0 NOT NULL,
    promedio_flow numeric(5,2) DEFAULT 0 NOT NULL,
    promedio_precision numeric(5,2) DEFAULT 0 NOT NULL,
    status text DEFAULT 'Rookie'::text,
    especialidad text DEFAULT 'Freestyle'::text,
    drone_principal text DEFAULT '5" Freestyle'::text,
    foto_url text,
    instagram text,
    ciudad text,
    activo boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    estilos_vuelo text DEFAULT 'Freestyle · Cinematic'::text,
    bio text,
    gear_setup text,
    youtube text,
    tiktok text,
    facebook text,
    website text,
    tag_piloto text,
    xp_sim integer DEFAULT 0 NOT NULL,
    tier_sim text DEFAULT 'D'::text NOT NULL,
    retos_sim_completados integer DEFAULT 0 NOT NULL,
    CONSTRAINT pilots_role_check CHECK ((role = ANY (ARRAY['pilot'::text, 'admin'::text])))
);

-- TABLE: public.post_likes

CREATE TABLE public.post_likes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    post_id uuid,
    pilot_id uuid,
    created_at timestamp with time zone DEFAULT now()
);

-- TABLE: public.ranks

CREATE TABLE public.ranks (
    tier text NOT NULL,
    nombre text NOT NULL,
    xp_min integer DEFAULT 0 NOT NULL,
    xp_max integer DEFAULT 999999 NOT NULL,
    color text,
    estrellas text,
    descripcion text
);

-- TABLE: public.regulation_feedback

CREATE TABLE public.regulation_feedback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    pilot_id uuid,
    pais text NOT NULL,
    mensaje text NOT NULL,
    estado text DEFAULT 'pendiente'::text,
    created_at timestamp with time zone DEFAULT now()
);

-- TABLE: public.regulations

CREATE TABLE public.regulations (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    country_code text NOT NULL,
    country text NOT NULL,
    authority text NOT NULL,
    summary text NOT NULL,
    tips text NOT NULL,
    rules_url text NOT NULL,
    map_url text NOT NULL,
    map_label text NOT NULL,
    orden integer DEFAULT 10,
    updated_at timestamp with time zone DEFAULT now()
);

-- TABLE: public.spot_comments

CREATE TABLE public.spot_comments (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    spot_id uuid NOT NULL,
    pilot_id uuid NOT NULL,
    comentario text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);

-- TABLE: public.spot_favorites

CREATE TABLE public.spot_favorites (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    pilot_id uuid NOT NULL,
    spot_id uuid NOT NULL,
    created_at timestamp with time zone DEFAULT now()
);

-- TABLE: public.spot_sessions

CREATE TABLE public.spot_sessions (
    room_code text NOT NULL,
    vtx_occupied jsonb DEFAULT '[]'::jsonb NOT NULL,
    lap_board jsonb DEFAULT '[]'::jsonb NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    owner_pilot_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    vtx_reservations jsonb DEFAULT '{}'::jsonb NOT NULL,
    revision bigint DEFAULT 0 NOT NULL,
    closed_at timestamp with time zone,
    vtx_details jsonb DEFAULT '{}'::jsonb NOT NULL
);

-- TABLE: public.spots

CREATE TABLE public.spots (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    pilot_id uuid NOT NULL,
    nombre text NOT NULL,
    descripcion text,
    tipo_spot text DEFAULT 'Bando'::text NOT NULL,
    nivel_riesgo text DEFAULT 'Medio'::text,
    lat double precision,
    lng double precision,
    solo_pilotos boolean DEFAULT false NOT NULL,
    foto_url text,
    video_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    latitud double precision,
    longitud double precision,
    pais text DEFAULT 'México'::text,
    ciudad text,
    municipio text,
    updated_by_name text,
    updated_at timestamp with time zone,
    tipo_vuelo text DEFAULT 'Freestyle / Bando'::text,
    acceso text DEFAULT 'Libre / Público'::text,
    interferencia_rf text DEFAULT 'Limpia (Baja)'::text,
    mejor_horario text DEFAULT 'Cualquier hora'::text
);

-- TABLE: public.submissions

CREATE TABLE public.submissions (
    id uuid DEFAULT extensions.uuid_generate_v4() NOT NULL,
    pilot_id uuid NOT NULL,
    challenge_id text NOT NULL,
    temporada text DEFAULT 'Season 1'::text NOT NULL,
    estado text DEFAULT 'pendiente'::text NOT NULL,
    video_entrega text,
    notas_piloto text,
    score_limpieza integer DEFAULT 0,
    score_flow integer DEFAULT 0,
    score_precision integer DEFAULT 0,
    bonus_execution integer DEFAULT 0,
    penalizacion integer DEFAULT 0,
    xp_final integer DEFAULT 0,
    observaciones text,
    calificado_por uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    reviewed_at timestamp with time zone,
    modo text DEFAULT 'irl'::text NOT NULL,
    CONSTRAINT submissions_estado_check CHECK ((estado = ANY (ARRAY['pendiente'::text, 'aprobado'::text, 'fallido'::text, 'rechazado'::text]))),
    CONSTRAINT submissions_modo_check CHECK ((modo = ANY (ARRAY['irl'::text, 'sim'::text])))
);

-- CONSTRAINT: nebula_private.pilot_claim_codes pilot_claim_codes_code_hash_key

ALTER TABLE ONLY nebula_private.pilot_claim_codes
    ADD CONSTRAINT pilot_claim_codes_code_hash_key UNIQUE (code_hash);

-- CONSTRAINT: nebula_private.pilot_claim_codes pilot_claim_codes_pilot_id_key

ALTER TABLE ONLY nebula_private.pilot_claim_codes
    ADD CONSTRAINT pilot_claim_codes_pilot_id_key UNIQUE (pilot_id);

-- CONSTRAINT: nebula_private.pilot_claim_codes pilot_claim_codes_pkey

ALTER TABLE ONLY nebula_private.pilot_claim_codes
    ADD CONSTRAINT pilot_claim_codes_pkey PRIMARY KEY (id);

-- CONSTRAINT: nebula_private.room_invites room_invites_pkey

ALTER TABLE ONLY nebula_private.room_invites
    ADD CONSTRAINT room_invites_pkey PRIMARY KEY (room_code);

-- CONSTRAINT: nebula_private.room_invites room_invites_token_key

ALTER TABLE ONLY nebula_private.room_invites
    ADD CONSTRAINT room_invites_token_key UNIQUE (token);

-- CONSTRAINT: nebula_private.room_lap_requests room_lap_requests_pkey

ALTER TABLE ONLY nebula_private.room_lap_requests
    ADD CONSTRAINT room_lap_requests_pkey PRIMARY KEY (room_code, pilot_id, request_id);

-- CONSTRAINT: nebula_private.room_members room_members_pkey

ALTER TABLE ONLY nebula_private.room_members
    ADD CONSTRAINT room_members_pkey PRIMARY KEY (room_code, pilot_id);

-- CONSTRAINT: public.academy_resources academy_resources_pkey

ALTER TABLE ONLY public.academy_resources
    ADD CONSTRAINT academy_resources_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.academy_resources academy_resources_slug_key

ALTER TABLE ONLY public.academy_resources
    ADD CONSTRAINT academy_resources_slug_key UNIQUE (slug);

-- CONSTRAINT: public.challenges challenges_pkey

ALTER TABLE ONLY public.challenges
    ADD CONSTRAINT challenges_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.cinematic_posts cinematic_posts_pkey

ALTER TABLE ONLY public.cinematic_posts
    ADD CONSTRAINT cinematic_posts_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.pilots pilots_auth_user_id_key

ALTER TABLE ONLY public.pilots
    ADD CONSTRAINT pilots_auth_user_id_key UNIQUE (auth_user_id);

-- CONSTRAINT: public.pilots pilots_legacy_id_key

ALTER TABLE ONLY public.pilots
    ADD CONSTRAINT pilots_legacy_id_key UNIQUE (legacy_id);

-- CONSTRAINT: public.pilots pilots_pkey

ALTER TABLE ONLY public.pilots
    ADD CONSTRAINT pilots_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.post_likes post_likes_pkey

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.post_likes post_likes_post_id_pilot_id_key

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_post_id_pilot_id_key UNIQUE (post_id, pilot_id);

-- CONSTRAINT: public.ranks ranks_pkey

ALTER TABLE ONLY public.ranks
    ADD CONSTRAINT ranks_pkey PRIMARY KEY (tier);

-- CONSTRAINT: public.regulation_feedback regulation_feedback_pkey

ALTER TABLE ONLY public.regulation_feedback
    ADD CONSTRAINT regulation_feedback_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.regulations regulations_country_key

ALTER TABLE ONLY public.regulations
    ADD CONSTRAINT regulations_country_key UNIQUE (country);

-- CONSTRAINT: public.regulations regulations_pkey

ALTER TABLE ONLY public.regulations
    ADD CONSTRAINT regulations_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.spot_comments spot_comments_pkey

ALTER TABLE ONLY public.spot_comments
    ADD CONSTRAINT spot_comments_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.spot_favorites spot_favorites_pilot_id_spot_id_key

ALTER TABLE ONLY public.spot_favorites
    ADD CONSTRAINT spot_favorites_pilot_id_spot_id_key UNIQUE (pilot_id, spot_id);

-- CONSTRAINT: public.spot_favorites spot_favorites_pkey

ALTER TABLE ONLY public.spot_favorites
    ADD CONSTRAINT spot_favorites_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.spot_sessions spot_sessions_pkey

ALTER TABLE ONLY public.spot_sessions
    ADD CONSTRAINT spot_sessions_pkey PRIMARY KEY (room_code);

-- CONSTRAINT: public.spots spots_pkey

ALTER TABLE ONLY public.spots
    ADD CONSTRAINT spots_pkey PRIMARY KEY (id);

-- CONSTRAINT: public.submissions submissions_pilot_challenge_unique

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_pilot_challenge_unique UNIQUE (pilot_id, challenge_id);

-- CONSTRAINT: public.submissions submissions_pkey

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_pkey PRIMARY KEY (id);

-- INDEX: nebula_private.nebula_lap_requests_pilot_idx

CREATE INDEX nebula_lap_requests_pilot_idx ON nebula_private.room_lap_requests USING btree (pilot_id);

-- INDEX: nebula_private.nebula_room_members_pilot_idx

CREATE INDEX nebula_room_members_pilot_idx ON nebula_private.room_members USING btree (pilot_id);

-- INDEX: public.academy_resources_catalog_idx

CREATE INDEX academy_resources_catalog_idx ON public.academy_resources USING btree (resource_type, sort_order);

-- INDEX: public.nebula_room_owner_idx

CREATE INDEX nebula_room_owner_idx ON public.spot_sessions USING btree (owner_pilot_id);

-- TRIGGER: public.academy_resources academy_resource_updated

CREATE TRIGGER academy_resource_updated BEFORE UPDATE ON public.academy_resources FOR EACH ROW EXECUTE FUNCTION nebula_private.touch_academy_resource();

-- TRIGGER: public.spot_sessions nebula_clean_vtx_details

CREATE TRIGGER nebula_clean_vtx_details BEFORE UPDATE OF vtx_reservations, vtx_details ON public.spot_sessions FOR EACH ROW EXECUTE FUNCTION nebula_private.clean_vtx_details();

-- TRIGGER: public.pilots nebula_protect_pilot_fields

CREATE TRIGGER nebula_protect_pilot_fields BEFORE UPDATE ON public.pilots FOR EACH ROW EXECUTE FUNCTION nebula_private.protect_pilot_fields();

-- TRIGGER: public.submissions nebula_protect_submission_fields

CREATE TRIGGER nebula_protect_submission_fields BEFORE INSERT OR UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION nebula_private.protect_submission_fields();

-- TRIGGER: public.challenges trg_challenges_recalc

CREATE TRIGGER trg_challenges_recalc AFTER UPDATE OF xp_base, bonus_xp, featured ON public.challenges FOR EACH ROW EXECUTE FUNCTION public.trg_sync_submissions_on_challenge_edit();

-- TRIGGER: public.submissions trg_submissions_recalc

CREATE TRIGGER trg_submissions_recalc AFTER INSERT OR DELETE OR UPDATE ON public.submissions FOR EACH ROW EXECUTE FUNCTION public.trg_sync_pilot_on_submission();

-- FK CONSTRAINT: nebula_private.pilot_claim_codes pilot_claim_codes_pilot_id_fkey

ALTER TABLE ONLY nebula_private.pilot_claim_codes
    ADD CONSTRAINT pilot_claim_codes_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: nebula_private.pilot_claim_codes pilot_claim_codes_used_by_fkey

ALTER TABLE ONLY nebula_private.pilot_claim_codes
    ADD CONSTRAINT pilot_claim_codes_used_by_fkey FOREIGN KEY (used_by) REFERENCES auth.users(id) ON DELETE SET NULL;

-- FK CONSTRAINT: nebula_private.room_invites room_invites_room_code_fkey

ALTER TABLE ONLY nebula_private.room_invites
    ADD CONSTRAINT room_invites_room_code_fkey FOREIGN KEY (room_code) REFERENCES public.spot_sessions(room_code) ON DELETE CASCADE;

-- FK CONSTRAINT: nebula_private.room_lap_requests room_lap_requests_pilot_id_fkey

ALTER TABLE ONLY nebula_private.room_lap_requests
    ADD CONSTRAINT room_lap_requests_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: nebula_private.room_lap_requests room_lap_requests_room_code_fkey

ALTER TABLE ONLY nebula_private.room_lap_requests
    ADD CONSTRAINT room_lap_requests_room_code_fkey FOREIGN KEY (room_code) REFERENCES public.spot_sessions(room_code) ON DELETE CASCADE;

-- FK CONSTRAINT: nebula_private.room_members room_members_pilot_id_fkey

ALTER TABLE ONLY nebula_private.room_members
    ADD CONSTRAINT room_members_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: nebula_private.room_members room_members_room_code_fkey

ALTER TABLE ONLY nebula_private.room_members
    ADD CONSTRAINT room_members_room_code_fkey FOREIGN KEY (room_code) REFERENCES public.spot_sessions(room_code) ON DELETE CASCADE;

-- FK CONSTRAINT: public.challenges challenges_nivel_fkey

ALTER TABLE ONLY public.challenges
    ADD CONSTRAINT challenges_nivel_fkey FOREIGN KEY (nivel) REFERENCES public.ranks(tier);

-- FK CONSTRAINT: public.cinematic_posts cinematic_posts_pilot_id_fkey

ALTER TABLE ONLY public.cinematic_posts
    ADD CONSTRAINT cinematic_posts_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.pilots pilots_auth_user_id_fkey

ALTER TABLE ONLY public.pilots
    ADD CONSTRAINT pilots_auth_user_id_fkey FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE SET NULL;

-- FK CONSTRAINT: public.pilots pilots_tier_actual_fkey

ALTER TABLE ONLY public.pilots
    ADD CONSTRAINT pilots_tier_actual_fkey FOREIGN KEY (tier_actual) REFERENCES public.ranks(tier);

-- FK CONSTRAINT: public.post_likes post_likes_pilot_id_fkey

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.post_likes post_likes_post_id_fkey

ALTER TABLE ONLY public.post_likes
    ADD CONSTRAINT post_likes_post_id_fkey FOREIGN KEY (post_id) REFERENCES public.cinematic_posts(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.regulation_feedback regulation_feedback_pilot_id_fkey

ALTER TABLE ONLY public.regulation_feedback
    ADD CONSTRAINT regulation_feedback_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE SET NULL;

-- FK CONSTRAINT: public.spot_comments spot_comments_pilot_id_fkey

ALTER TABLE ONLY public.spot_comments
    ADD CONSTRAINT spot_comments_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.spot_comments spot_comments_spot_id_fkey

ALTER TABLE ONLY public.spot_comments
    ADD CONSTRAINT spot_comments_spot_id_fkey FOREIGN KEY (spot_id) REFERENCES public.spots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.spot_favorites spot_favorites_pilot_id_fkey

ALTER TABLE ONLY public.spot_favorites
    ADD CONSTRAINT spot_favorites_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.spot_favorites spot_favorites_spot_id_fkey

ALTER TABLE ONLY public.spot_favorites
    ADD CONSTRAINT spot_favorites_spot_id_fkey FOREIGN KEY (spot_id) REFERENCES public.spots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.spot_sessions spot_sessions_owner_pilot_id_fkey

ALTER TABLE ONLY public.spot_sessions
    ADD CONSTRAINT spot_sessions_owner_pilot_id_fkey FOREIGN KEY (owner_pilot_id) REFERENCES public.pilots(id) ON DELETE RESTRICT;

-- FK CONSTRAINT: public.spots spots_pilot_id_fkey

ALTER TABLE ONLY public.spots
    ADD CONSTRAINT spots_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.submissions submissions_calificado_por_fkey

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_calificado_por_fkey FOREIGN KEY (calificado_por) REFERENCES public.pilots(id);

-- FK CONSTRAINT: public.submissions submissions_challenge_id_fkey

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_challenge_id_fkey FOREIGN KEY (challenge_id) REFERENCES public.challenges(id) ON DELETE CASCADE;

-- FK CONSTRAINT: public.submissions submissions_pilot_id_fkey

ALTER TABLE ONLY public.submissions
    ADD CONSTRAINT submissions_pilot_id_fkey FOREIGN KEY (pilot_id) REFERENCES public.pilots(id) ON DELETE CASCADE;

-- ROW SECURITY: nebula_private.pilot_claim_codes

ALTER TABLE nebula_private.pilot_claim_codes ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: nebula_private.room_invites

ALTER TABLE nebula_private.room_invites ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: nebula_private.room_lap_requests

ALTER TABLE nebula_private.room_lap_requests ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: nebula_private.room_members

ALTER TABLE nebula_private.room_members ENABLE ROW LEVEL SECURITY;

-- POLICY: public.regulations Admins gestionan normatividad

CREATE POLICY "Admins gestionan normatividad" ON public.regulations USING ((EXISTS ( SELECT 1
   FROM public.pilots
  WHERE ((pilots.auth_user_id = auth.uid()) AND (pilots.role = 'admin'::text)))));

-- POLICY: public.spot_favorites Favoritos lectura general

CREATE POLICY "Favoritos lectura general" ON public.spot_favorites FOR SELECT USING (true);

-- POLICY: public.regulation_feedback Juez gestiona feedback normatividad

CREATE POLICY "Juez gestiona feedback normatividad" ON public.regulation_feedback FOR DELETE USING ((EXISTS ( SELECT 1
   FROM public.pilots
  WHERE ((pilots.auth_user_id = auth.uid()) AND (pilots.role = 'admin'::text)))));

-- POLICY: public.challenges Lectura publica challenges

CREATE POLICY "Lectura publica challenges" ON public.challenges FOR SELECT USING (true);

-- POLICY: public.pilots Lectura publica pilots

CREATE POLICY "Lectura publica pilots" ON public.pilots FOR SELECT USING (true);

-- POLICY: public.ranks Lectura publica ranks

CREATE POLICY "Lectura publica ranks" ON public.ranks FOR SELECT USING (true);

-- POLICY: public.spot_comments Lectura publica spot_comments

CREATE POLICY "Lectura publica spot_comments" ON public.spot_comments FOR SELECT USING (true);

-- POLICY: public.spots Lectura spots

CREATE POLICY "Lectura spots" ON public.spots FOR SELECT USING (((solo_pilotos = false) OR (auth.uid() IS NOT NULL)));

-- POLICY: public.regulations Normatividad lectura publica

CREATE POLICY "Normatividad lectura publica" ON public.regulations FOR SELECT USING (true);

-- POLICY: public.spot_comments Piloto comenta spot

CREATE POLICY "Piloto comenta spot" ON public.spot_comments FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM public.pilots
  WHERE ((pilots.id = spot_comments.pilot_id) AND (pilots.auth_user_id = auth.uid())))));

-- POLICY: public.spots Piloto crea spot

CREATE POLICY "Piloto crea spot" ON public.spots FOR INSERT WITH CHECK ((EXISTS ( SELECT 1
   FROM public.pilots
  WHERE ((pilots.id = spots.pilot_id) AND (pilots.auth_user_id = auth.uid())))));

-- POLICY: public.spot_favorites Piloto gestiona sus favoritos

CREATE POLICY "Piloto gestiona sus favoritos" ON public.spot_favorites USING ((EXISTS ( SELECT 1
   FROM public.pilots
  WHERE ((pilots.id = spot_favorites.pilot_id) AND (pilots.auth_user_id = auth.uid())))));

-- POLICY: public.spots Pilotos editan y borran spots

CREATE POLICY "Pilotos editan y borran spots" ON public.spots USING ((auth.uid() IS NOT NULL));

-- POLICY: public.academy_resources academy_admin_delete

CREATE POLICY academy_admin_delete ON public.academy_resources FOR DELETE TO authenticated USING (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.academy_resources academy_admin_insert

CREATE POLICY academy_admin_insert ON public.academy_resources FOR INSERT TO authenticated WITH CHECK (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.academy_resources academy_admin_update

CREATE POLICY academy_admin_update ON public.academy_resources FOR UPDATE TO authenticated USING (( SELECT nebula_private.is_admin() AS is_admin)) WITH CHECK (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.academy_resources academy_anon_read

CREATE POLICY academy_anon_read ON public.academy_resources FOR SELECT TO anon USING (is_published);

-- POLICY: public.academy_resources academy_authenticated_read

CREATE POLICY academy_authenticated_read ON public.academy_resources FOR SELECT TO authenticated USING ((is_published OR ( SELECT nebula_private.is_admin() AS is_admin)));

-- ROW SECURITY: public.academy_resources

ALTER TABLE public.academy_resources ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.challenges

ALTER TABLE public.challenges ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.cinematic_posts

ALTER TABLE public.cinematic_posts ENABLE ROW LEVEL SECURITY;

-- POLICY: public.challenges nebula_admin_manage_challenges

CREATE POLICY nebula_admin_manage_challenges ON public.challenges TO authenticated USING (( SELECT nebula_private.is_admin() AS is_admin)) WITH CHECK (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.post_likes nebula_likes_public_read

CREATE POLICY nebula_likes_public_read ON public.post_likes FOR SELECT TO authenticated, anon USING ((EXISTS ( SELECT 1
   FROM public.cinematic_posts p
  WHERE ((p.id = post_likes.post_id) AND (p.estado = 'aprobado'::text)))));

-- POLICY: public.pilots nebula_pilots_update

CREATE POLICY nebula_pilots_update ON public.pilots FOR UPDATE TO authenticated USING (((auth_user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT nebula_private.is_admin() AS is_admin))) WITH CHECK (((auth_user_id = ( SELECT auth.uid() AS uid)) OR ( SELECT nebula_private.is_admin() AS is_admin)));

-- POLICY: public.cinematic_posts nebula_posts_admin

CREATE POLICY nebula_posts_admin ON public.cinematic_posts TO authenticated USING (( SELECT nebula_private.is_admin() AS is_admin)) WITH CHECK (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.cinematic_posts nebula_posts_owner_insert

CREATE POLICY nebula_posts_owner_insert ON public.cinematic_posts FOR INSERT TO authenticated WITH CHECK (((estado = 'pendiente'::text) AND (likes_count = 0) AND (EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = cinematic_posts.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid)))))));

-- POLICY: public.cinematic_posts nebula_posts_owner_read

CREATE POLICY nebula_posts_owner_read ON public.cinematic_posts FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = cinematic_posts.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid))))));

-- POLICY: public.cinematic_posts nebula_posts_public_read

CREATE POLICY nebula_posts_public_read ON public.cinematic_posts FOR SELECT TO authenticated, anon USING ((estado = 'aprobado'::text));

-- POLICY: public.spot_sessions nebula_rooms_member_read

CREATE POLICY nebula_rooms_member_read ON public.spot_sessions FOR SELECT TO authenticated USING (((owner_pilot_id IS NOT NULL) AND nebula_private.is_room_member(room_code)));

-- POLICY: public.submissions nebula_submissions_admin

CREATE POLICY nebula_submissions_admin ON public.submissions TO authenticated USING (( SELECT nebula_private.is_admin() AS is_admin)) WITH CHECK (( SELECT nebula_private.is_admin() AS is_admin));

-- POLICY: public.submissions nebula_submissions_owner_insert

CREATE POLICY nebula_submissions_owner_insert ON public.submissions FOR INSERT TO authenticated WITH CHECK (((estado = 'pendiente'::text) AND (EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = submissions.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid)))))));

-- POLICY: public.submissions nebula_submissions_owner_read

CREATE POLICY nebula_submissions_owner_read ON public.submissions FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = submissions.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid))))));

-- POLICY: public.submissions nebula_submissions_owner_retry

CREATE POLICY nebula_submissions_owner_retry ON public.submissions FOR UPDATE TO authenticated USING (((estado = 'rechazado'::text) AND (EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = submissions.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid))))))) WITH CHECK (((estado = 'pendiente'::text) AND (EXISTS ( SELECT 1
   FROM public.pilots p
  WHERE ((p.id = submissions.pilot_id) AND (p.auth_user_id = ( SELECT auth.uid() AS uid)))))));

-- POLICY: public.submissions nebula_submissions_public_read

CREATE POLICY nebula_submissions_public_read ON public.submissions FOR SELECT TO authenticated, anon USING ((estado = 'aprobado'::text));

-- ROW SECURITY: public.pilots

ALTER TABLE public.pilots ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.post_likes

ALTER TABLE public.post_likes ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.ranks

ALTER TABLE public.ranks ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.regulation_feedback

ALTER TABLE public.regulation_feedback ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.regulations

ALTER TABLE public.regulations ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.spot_comments

ALTER TABLE public.spot_comments ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.spot_favorites

ALTER TABLE public.spot_favorites ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.spot_sessions

ALTER TABLE public.spot_sessions ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.spots

ALTER TABLE public.spots ENABLE ROW LEVEL SECURITY;

-- ROW SECURITY: public.submissions

ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;

-- ACL: -.SCHEMA nebula_private

GRANT USAGE ON SCHEMA nebula_private TO authenticated;

-- ACL: nebula_private.FUNCTION clean_vtx_details()

REVOKE ALL ON FUNCTION nebula_private.clean_vtx_details() FROM PUBLIC;

-- ACL: nebula_private.FUNCTION create_room()

REVOKE ALL ON FUNCTION nebula_private.create_room() FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.create_room() TO authenticated;

-- ACL: nebula_private.FUNCTION is_admin()

REVOKE ALL ON FUNCTION nebula_private.is_admin() FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.is_admin() TO authenticated;

-- ACL: nebula_private.FUNCTION is_room_member(p_room_code text)

REVOKE ALL ON FUNCTION nebula_private.is_room_member(p_room_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.is_room_member(p_room_code text) TO authenticated;

-- ACL: nebula_private.FUNCTION join_room(p_room_code text)

REVOKE ALL ON FUNCTION nebula_private.join_room(p_room_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.join_room(p_room_code text) TO authenticated;

-- ACL: nebula_private.FUNCTION manage_room_invite(p_room_code text, p_rotate boolean)

REVOKE ALL ON FUNCTION nebula_private.manage_room_invite(p_room_code text, p_rotate boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.manage_room_invite(p_room_code text, p_rotate boolean) TO authenticated;

-- ACL: nebula_private.FUNCTION protect_pilot_fields()

REVOKE ALL ON FUNCTION nebula_private.protect_pilot_fields() FROM PUBLIC;

-- ACL: nebula_private.FUNCTION protect_submission_fields()

REVOKE ALL ON FUNCTION nebula_private.protect_submission_fields() FROM PUBLIC;

-- ACL: nebula_private.FUNCTION room_action(p_room_code text, p_action text, p_payload jsonb)

REVOKE ALL ON FUNCTION nebula_private.room_action(p_room_code text, p_action text, p_payload jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION nebula_private.room_action(p_room_code text, p_action text, p_payload jsonb) TO authenticated;

-- ACL: nebula_private.FUNCTION room_action_core(p_room_code text, p_action text, p_payload jsonb)

REVOKE ALL ON FUNCTION nebula_private.room_action_core(p_room_code text, p_action text, p_payload jsonb) FROM PUBLIC;

-- ACL: nebula_private.FUNCTION touch_academy_resource()

REVOKE ALL ON FUNCTION nebula_private.touch_academy_resource() FROM PUBLIC;

-- ACL: public.FUNCTION claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text)

REVOKE ALL ON FUNCTION public.claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text) TO service_role;
GRANT ALL ON FUNCTION public.claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text) TO authenticated;

-- ACL: public.FUNCTION compute_nebula_tier(p_xp integer)

GRANT ALL ON FUNCTION public.compute_nebula_tier(p_xp integer) TO anon;
GRANT ALL ON FUNCTION public.compute_nebula_tier(p_xp integer) TO authenticated;
GRANT ALL ON FUNCTION public.compute_nebula_tier(p_xp integer) TO service_role;

-- ACL: public.FUNCTION generate_pilot_claim_code(p_pilot_id uuid)

REVOKE ALL ON FUNCTION public.generate_pilot_claim_code(p_pilot_id uuid) FROM PUBLIC;

-- ACL: public.FUNCTION handle_new_user()

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC;
GRANT ALL ON FUNCTION public.handle_new_user() TO service_role;

-- ACL: public.FUNCTION handle_submission_approval()

REVOKE ALL ON FUNCTION public.handle_submission_approval() FROM PUBLIC;
GRANT ALL ON FUNCTION public.handle_submission_approval() TO service_role;

-- ACL: public.FUNCTION nebula_create_room()

REVOKE ALL ON FUNCTION public.nebula_create_room() FROM PUBLIC;
GRANT ALL ON FUNCTION public.nebula_create_room() TO service_role;
GRANT ALL ON FUNCTION public.nebula_create_room() TO authenticated;

-- ACL: public.FUNCTION nebula_join_room(p_room_code text)

REVOKE ALL ON FUNCTION public.nebula_join_room(p_room_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.nebula_join_room(p_room_code text) TO service_role;
GRANT ALL ON FUNCTION public.nebula_join_room(p_room_code text) TO authenticated;

-- ACL: public.FUNCTION nebula_room_action(p_room_code text, p_action text, p_payload jsonb)

REVOKE ALL ON FUNCTION public.nebula_room_action(p_room_code text, p_action text, p_payload jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.nebula_room_action(p_room_code text, p_action text, p_payload jsonb) TO service_role;
GRANT ALL ON FUNCTION public.nebula_room_action(p_room_code text, p_action text, p_payload jsonb) TO authenticated;

-- ACL: public.FUNCTION nebula_room_invite(p_room_code text, p_rotate boolean)

REVOKE ALL ON FUNCTION public.nebula_room_invite(p_room_code text, p_rotate boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.nebula_room_invite(p_room_code text, p_rotate boolean) TO service_role;
GRANT ALL ON FUNCTION public.nebula_room_invite(p_room_code text, p_rotate boolean) TO authenticated;

-- ACL: public.FUNCTION recalc_pilot_stats(p_target_pilot_id uuid)

REVOKE ALL ON FUNCTION public.recalc_pilot_stats(p_target_pilot_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.recalc_pilot_stats(p_target_pilot_id uuid) TO service_role;

-- ACL: public.FUNCTION recalculate_all_pilots_xp()

REVOKE ALL ON FUNCTION public.recalculate_all_pilots_xp() FROM PUBLIC;
GRANT ALL ON FUNCTION public.recalculate_all_pilots_xp() TO service_role;

-- ACL: public.FUNCTION recalculate_pilot_stats()

REVOKE ALL ON FUNCTION public.recalculate_pilot_stats() FROM PUBLIC;
GRANT ALL ON FUNCTION public.recalculate_pilot_stats() TO service_role;

-- ACL: public.FUNCTION redeem_pilot_claim_code(p_code text)

REVOKE ALL ON FUNCTION public.redeem_pilot_claim_code(p_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.redeem_pilot_claim_code(p_code text) TO service_role;
GRANT ALL ON FUNCTION public.redeem_pilot_claim_code(p_code text) TO authenticated;

-- ACL: public.FUNCTION toggle_post_like(p_post_id uuid, p_pilot_id uuid)

REVOKE ALL ON FUNCTION public.toggle_post_like(p_post_id uuid, p_pilot_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.toggle_post_like(p_post_id uuid, p_pilot_id uuid) TO service_role;
GRANT ALL ON FUNCTION public.toggle_post_like(p_post_id uuid, p_pilot_id uuid) TO authenticated;

-- ACL: public.FUNCTION trg_sync_pilot_on_submission()

REVOKE ALL ON FUNCTION public.trg_sync_pilot_on_submission() FROM PUBLIC;
GRANT ALL ON FUNCTION public.trg_sync_pilot_on_submission() TO service_role;

-- ACL: public.FUNCTION trg_sync_pilot_xp()

REVOKE ALL ON FUNCTION public.trg_sync_pilot_xp() FROM PUBLIC;
GRANT ALL ON FUNCTION public.trg_sync_pilot_xp() TO service_role;

-- ACL: public.FUNCTION trg_sync_submissions_on_challenge_edit()

REVOKE ALL ON FUNCTION public.trg_sync_submissions_on_challenge_edit() FROM PUBLIC;
GRANT ALL ON FUNCTION public.trg_sync_submissions_on_challenge_edit() TO service_role;

-- ACL: public.TABLE academy_resources

GRANT ALL ON TABLE public.academy_resources TO service_role;
GRANT SELECT ON TABLE public.academy_resources TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.academy_resources TO authenticated;

-- ACL: public.TABLE challenges

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.challenges TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.challenges TO authenticated;
GRANT ALL ON TABLE public.challenges TO service_role;

-- ACL: public.TABLE cinematic_posts

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cinematic_posts TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.cinematic_posts TO authenticated;
GRANT ALL ON TABLE public.cinematic_posts TO service_role;

-- ACL: public.TABLE pilots

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.pilots TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.pilots TO authenticated;
GRANT ALL ON TABLE public.pilots TO service_role;

-- ACL: public.TABLE post_likes

GRANT SELECT ON TABLE public.post_likes TO anon;
GRANT SELECT ON TABLE public.post_likes TO authenticated;
GRANT ALL ON TABLE public.post_likes TO service_role;

-- ACL: public.TABLE ranks

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.ranks TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.ranks TO authenticated;
GRANT ALL ON TABLE public.ranks TO service_role;

-- ACL: public.TABLE regulation_feedback

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.regulation_feedback TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.regulation_feedback TO authenticated;
GRANT ALL ON TABLE public.regulation_feedback TO service_role;

-- ACL: public.TABLE regulations

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.regulations TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.regulations TO authenticated;
GRANT ALL ON TABLE public.regulations TO service_role;

-- ACL: public.TABLE spot_comments

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spot_comments TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spot_comments TO authenticated;
GRANT ALL ON TABLE public.spot_comments TO service_role;

-- ACL: public.TABLE spot_favorites

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spot_favorites TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spot_favorites TO authenticated;
GRANT ALL ON TABLE public.spot_favorites TO service_role;

-- ACL: public.TABLE spot_sessions

GRANT ALL ON TABLE public.spot_sessions TO service_role;
GRANT SELECT ON TABLE public.spot_sessions TO authenticated;

-- ACL: public.TABLE spots

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spots TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.spots TO authenticated;
GRANT ALL ON TABLE public.spots TO service_role;

-- ACL: public.TABLE submissions

GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.submissions TO anon;
GRANT SELECT,INSERT,DELETE,UPDATE ON TABLE public.submissions TO authenticated;
GRANT ALL ON TABLE public.submissions TO service_role;

CREATE POLICY "Lectura feedback normatividad" ON public.regulation_feedback FOR SELECT TO authenticated
      USING (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid())
        AND (p.id = pilot_id OR p.role = 'admin')));

CREATE POLICY "Pilotos envian feedback normatividad" ON public.regulation_feedback FOR INSERT TO authenticated
      WITH CHECK (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid()) AND p.id = pilot_id));

ALTER PUBLICATION supabase_realtime ADD TABLE public.spot_sessions;

-- Preserve the reviewed API role grants when a new Supabase stack uses
-- broader default privileges for the owner that creates application objects.
REVOKE ALL ON TABLE
  public.academy_resources, public.challenges, public.cinematic_posts,
  public.pilots, public.post_likes, public.ranks, public.regulation_feedback,
  public.regulations, public.spot_comments, public.spot_favorites,
  public.spot_sessions, public.spots, public.submissions
  FROM PUBLIC, anon, authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE
  public.challenges, public.cinematic_posts, public.pilots, public.ranks,
  public.regulation_feedback, public.regulations, public.spot_comments,
  public.spot_favorites, public.spots, public.submissions
  TO anon, authenticated;
GRANT SELECT ON TABLE public.academy_resources, public.post_likes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON TABLE public.academy_resources TO authenticated;
GRANT SELECT ON TABLE public.spot_sessions TO authenticated;

REVOKE EXECUTE ON FUNCTION
  public.handle_new_user(), public.handle_submission_approval(),
  public.recalc_pilot_stats(uuid), public.recalculate_all_pilots_xp(),
  public.recalculate_pilot_stats(), public.trg_sync_pilot_on_submission(),
  public.trg_sync_pilot_xp(), public.trg_sync_submissions_on_challenge_edit()
  FROM PUBLIC, anon, authenticated;

REVOKE EXECUTE ON FUNCTION
  public.claim_or_create_pilot(text, text, text, text, text),
  public.nebula_create_room(), public.nebula_join_room(text),
  public.nebula_room_action(text, text, jsonb), public.nebula_room_invite(text, boolean),
  public.toggle_post_like(uuid, uuid)
  FROM PUBLIC, anon;

COMMIT;
