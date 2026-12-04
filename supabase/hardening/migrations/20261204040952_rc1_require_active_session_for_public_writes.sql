-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Apply after both signed RC1 migrations, subject to owner approval.

BEGIN;

SET LOCAL lock_timeout = '5s';

DO $$
BEGIN
    IF to_regprocedure('nebula_private.pilot_session_allowed()') IS NULL
       OR to_regprocedure('public.claim_or_create_pilot(text,text,text,text,text)') IS NULL
       OR to_regprocedure('public.toggle_post_like(uuid,uuid)') IS NULL THEN
        RAISE EXCEPTION 'Install and verify both RC1 migrations before this patch';
    END IF;
END;
$$;

-- Keep the existing signatures, grants, ownership and pinned search paths.
CREATE OR REPLACE FUNCTION public.claim_or_create_pilot(p_legacy_id text, p_nombre_piloto text, p_drone_principal text, p_especialidad text, p_instagram text)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_user uuid := auth.uid();
    v_legacy_id text;
BEGIN
    IF NOT nebula_private.pilot_session_allowed() THEN
        RAISE EXCEPTION 'Valid session required' USING ERRCODE = '42501';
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
$function$
;

CREATE OR REPLACE FUNCTION public.toggle_post_like(p_post_id uuid, p_pilot_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
    IF NOT nebula_private.pilot_session_allowed() OR NOT EXISTS (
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
$function$
;

COMMIT;
