-- Correzioni dell'audit di sicurezza (SECURITY_AUDIT.md), secondo blocco:
-- M-04, M-05, M-08 e B-04. Copia di 0094_security_audit_fixes_2.sql; i limiti
-- del bucket homework-files (20 MB e tipi ammessi) sono applicati con lo
-- strumento di storage perché la modifica SQL del bucket non è consentita.

-- M-04
REVOKE ALL ON FUNCTION public.consume_streak_freeze(uuid, text, text, boolean, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_streak_freeze(uuid, text, text, boolean, uuid, integer)
  TO service_role;

-- M-05
CREATE OR REPLACE FUNCTION public.new_certificate_code(_year int)
RETURNS text
LANGUAGE plpgsql
VOLATILE
SET search_path = public, pg_temp
AS $$
DECLARE
  v_alphabet constant text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  v_uuid bytea := uuid_send(gen_random_uuid());
  v_bytes bytea := substring(v_uuid FROM 1 FOR 6) || substring(v_uuid FROM 11 FOR 6);
  v_code text := '';
BEGIN
  FOR i IN 0..9 LOOP
    v_code := v_code || substr(v_alphabet, 1 + get_byte(v_bytes, i) % 32, 1);
  END LOOP;
  RETURN 'TL-' || _year || '-' || v_code;
END;
$$;
REVOKE ALL ON FUNCTION public.new_certificate_code(int) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.verify_certificate(p_code text)
RETURNS TABLE (
  code text,
  is_public boolean,
  student_name text,
  course_title text,
  course_emoji text,
  teacher_name text,
  issued_on date,
  hard_skills text[],
  soft_skills text[]
)
LANGUAGE plpgsql
VOLATILE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_headers json;
  v_ip text;
  v_limit jsonb;
BEGIN
  BEGIN
    v_headers := nullif(current_setting('request.headers', true), '')::json;
  EXCEPTION WHEN others THEN
    v_headers := NULL;
  END;
  v_ip := coalesce(
    nullif(btrim(v_headers ->> 'cf-connecting-ip'), ''),
    nullif(btrim(v_headers ->> 'x-real-ip'), ''),
    nullif(btrim(split_part(v_headers ->> 'x-forwarded-for', ',', 1)), '')
  );

  IF v_ip IS NOT NULL THEN
    v_limit := public.check_rate_limit(v_ip, 'verify_certificate', 20, 600);
    IF (v_limit ->> 'allowed')::boolean IS FALSE THEN
      RAISE EXCEPTION 'Troppe verifiche, riprova tra qualche minuto'
        USING ERRCODE = 'P0001', HINT = 'rate_limited';
    END IF;
  END IF;

  RETURN QUERY
  SELECT
    c.code,
    c.shared_at IS NOT NULL,
    CASE WHEN c.shared_at IS NOT NULL THEN c.student_name ELSE (
      SELECT string_agg(upper(left(w, 1)) || '.', ' ')
      FROM regexp_split_to_table(btrim(c.student_name), '\s+') AS w
      WHERE w <> ''
    ) END,
    c.course_title,
    c.course_emoji,
    CASE WHEN c.shared_at IS NOT NULL THEN c.teacher_name END,
    c.issued_on,
    CASE WHEN c.shared_at IS NOT NULL THEN c.hard_skills ELSE '{}'::text[] END,
    CASE WHEN c.shared_at IS NOT NULL THEN c.soft_skills ELSE '{}'::text[] END
  FROM public.course_certificates c
  WHERE length(p_code) <= 40 AND c.code = upper(btrim(p_code));
END;
$$;

REVOKE ALL ON FUNCTION public.verify_certificate(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.verify_certificate(text) TO anon, authenticated, service_role;

-- B-04
DO $$
DECLARE
  f record;
  p record;
  v_helpers constant text[] := ARRAY[
    'get_children_ids',
    'is_parent_of', 'is_parent_of_enrolled', 'is_parent_of_group', 'is_parent_of_teacher',
    'is_teacher_of_course', 'is_teacher_of_course_slug', 'is_teacher_of_group',
    'is_teacher_of_student', 'is_teacher_of_student_in_course',
    'is_enrolled_in_course', 'is_enrolled_for_homework', 'is_enrolled_for_lesson',
    'is_enrolled_for_task',
    'is_student_in_group'
  ];
  v_service_only constant text[] := ARRAY['check_login_rate_limit', 'is_email_blocked'];
  v_pattern text;
BEGIN
  v_pattern := '\m(' || array_to_string(v_helpers, '|') || ')\s*\(';
  FOR p IN
    SELECT schemaname, tablename, policyname, roles
    FROM pg_policies
    WHERE schemaname IN ('public', 'storage')
      AND (roles && ARRAY['public', 'anon']::name[])
      AND (coalesce(qual, '') ~ v_pattern OR coalesce(with_check, '') ~ v_pattern)
  LOOP
    RAISE NOTICE 'B-04: policy "%" su %.% da % a authenticated',
      p.policyname, p.schemaname, p.tablename, p.roles;
    EXECUTE format('ALTER POLICY %I ON %I.%I TO authenticated',
      p.policyname, p.schemaname, p.tablename);
  END LOOP;

  FOR f IN
    SELECT pr.oid::regprocedure AS sig
    FROM pg_proc pr JOIN pg_namespace n ON n.oid = pr.pronamespace
    WHERE n.nspname = 'public' AND pr.proname = ANY (v_helpers)
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.sig);
  END LOOP;

  FOR f IN
    SELECT pr.oid::regprocedure AS sig
    FROM pg_proc pr JOIN pg_namespace n ON n.oid = pr.pronamespace
    WHERE n.nspname = 'public' AND pr.proname = ANY (v_service_only)
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO service_role', f.sig);
  END LOOP;
END;
$$;

-- M-08
CREATE OR REPLACE FUNCTION public.has_active_enrollment()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.enrollments
    WHERE student_id = auth.uid() AND status = 'active'
  )
$$;
REVOKE ALL ON FUNCTION public.has_active_enrollment() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_active_enrollment() TO authenticated, service_role;

DROP POLICY IF EXISTS "Students upload to own folder" ON storage.objects;
CREATE POLICY "Students upload to own folder"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'homework-files'
  AND auth.uid() IS NOT NULL
  AND (storage.foldername(name))[1] = auth.uid()::text
  AND public.has_active_enrollment()
);