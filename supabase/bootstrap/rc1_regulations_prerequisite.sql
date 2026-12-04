-- Copyright (c) 2026 Geovanni Lima
-- SPDX-License-Identifier: MIT
-- Structural prerequisite for an established DEV baseline missing Regulations.
-- Run only after validating the target and established public.pilots contract.
BEGIN;

DO $$
BEGIN
  IF to_regclass('public.pilots') IS NULL THEN
    RAISE EXCEPTION 'Install the verified Nebula application baseline before RC1';
  END IF;

  IF to_regclass('public.regulations') IS NULL THEN
    CREATE TABLE public.regulations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      country_code text NOT NULL,
      country text NOT NULL UNIQUE,
      authority text NOT NULL,
      summary text NOT NULL,
      tips text NOT NULL,
      rules_url text NOT NULL,
      map_url text NOT NULL,
      map_label text NOT NULL,
      orden integer DEFAULT 10,
      updated_at timestamptz DEFAULT now()
    );
    ALTER TABLE public.regulations ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.regulations FROM PUBLIC, anon, authenticated;
    GRANT SELECT ON public.regulations TO anon, authenticated;
    GRANT INSERT, UPDATE, DELETE ON public.regulations TO authenticated;
    CREATE POLICY "Normatividad lectura publica" ON public.regulations FOR SELECT TO anon, authenticated USING (true);
    CREATE POLICY "Admins gestionan normatividad" ON public.regulations FOR ALL TO authenticated
      USING (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid()) AND p.role = 'admin'))
      WITH CHECK (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid()) AND p.role = 'admin'));
  END IF;

  IF to_regclass('public.regulation_feedback') IS NULL THEN
    CREATE TABLE public.regulation_feedback (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      pilot_id uuid REFERENCES public.pilots(id) ON DELETE SET NULL,
      pais text NOT NULL,
      mensaje text NOT NULL,
      estado text DEFAULT 'pendiente',
      created_at timestamptz DEFAULT now()
    );
    ALTER TABLE public.regulation_feedback ENABLE ROW LEVEL SECURITY;
    REVOKE ALL ON public.regulation_feedback FROM PUBLIC, anon, authenticated;
    GRANT SELECT, INSERT, DELETE ON public.regulation_feedback TO authenticated;
    -- These names are replaced by the first RC1 migration. The prerequisite
    -- already restricts suggestions to their author and administrators.
    CREATE POLICY "Lectura feedback normatividad" ON public.regulation_feedback FOR SELECT TO authenticated
      USING (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid())
        AND (p.id = pilot_id OR p.role = 'admin')));
    CREATE POLICY "Pilotos envian feedback normatividad" ON public.regulation_feedback FOR INSERT TO authenticated
      WITH CHECK (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid()) AND p.id = pilot_id));
    CREATE POLICY "Juez gestiona feedback normatividad" ON public.regulation_feedback FOR DELETE TO authenticated
      USING (EXISTS (SELECT FROM public.pilots p WHERE p.auth_user_id = (SELECT auth.uid()) AND p.role = 'admin'));
  END IF;
END;
$$;

COMMIT;
