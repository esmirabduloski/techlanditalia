-- Correzioni dell'audit di sicurezza (SECURITY_AUDIT.md), secondo blocco:
-- M-04, M-05, M-08 e B-04.
--
-- M-04  consume_streak_freeze(_student_id, ...) è SECURITY DEFINER, non
--       controlla chi chiama ed era concessa ad authenticated: chiunque poteva
--       consumare i congelamenti della serie di un altro studente. Ora la
--       chiamano solo use_my_streak_freeze (che verifica studente, genitore o
--       admin) e i trigger della serie, che girano come proprietario.
--
-- M-05  i codici degli attestati erano TL-<anno>- più 5 caratteri presi con
--       random(): circa 33 milioni di combinazioni, enumerabili su
--       verify_certificate. I nuovi codici hanno 10 caratteri da una sorgente
--       casuale crittografica (gen_random_uuid), cioè circa 10^15
--       combinazioni. I codici già stampati restano validi e non cambiano:
--       per proteggerli verify_certificate accetta al massimo 20 verifiche
--       ogni 10 minuti per IP (check_rate_limit, la stessa usata dalle edge
--       function). La pagina /attestato non cambia: oltre il limite mostra il
--       messaggio di errore che già ha.
--
-- B-04  le funzioni di supporto delle policy (is_parent_of*, is_teacher_of*,
--       is_enrolled_*, is_student_in_group, get_children_ids) erano chiamabili
--       anche senza login: chi conosceva un ID scopriva legami genitore-figlio
--       e iscrizioni. Ora le esegue solo chi ha fatto il login.
--       check_login_rate_limit e is_email_blocked le usano solo le edge
--       function con la chiave di servizio: ora sono riservate a service_role.
--       Le policy che usano queste funzioni ed erano "TO public" passano a
--       "TO authenticated": dipendono tutte da auth.uid(), quindi per anon non
--       davano accesso a niente, ma senza questo cambio una lettura anonima di
--       quelle tabelle fallirebbe con "permission denied for function".
--
-- M-08  il bucket homework-files non aveva limiti: qualsiasi utente
--       autenticato poteva caricarci file di ogni tipo e dimensione senza
--       passare da validate-file-upload. Ora il bucket accetta al massimo
--       20 MB (lo stesso limite del modulo di consegna) e solo i tipi che il
--       modulo accetta, e caricare richiede almeno un'iscrizione attiva.

-- ---------------------------------------------------------------------------
-- M-04
-- ---------------------------------------------------------------------------

REVOKE ALL ON FUNCTION public.consume_streak_freeze(uuid, text, text, boolean, uuid, integer)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_streak_freeze(uuid, text, text, boolean, uuid, integer)
  TO service_role;

-- ---------------------------------------------------------------------------
-- M-05
-- ---------------------------------------------------------------------------

-- Byte 0-5 e 10-15 di un UUID v4 sono tutti casuali (6-9 contengono versione
-- e variante). 256 è multiplo di 32, quindi byte % 32 non sbilancia l'alfabeto.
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

-- Stesse colonne e stessa logica della 0064, più il limite per IP.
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
  -- Header della richiesta HTTP (PostgREST). Come clientIp() delle edge
  -- function: cf-connecting-ip lo scrive Cloudflare ed è l'unico affidabile.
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

  -- Senza header (chiamata da SQL o da un'altra funzione) non c'è un IP da limitare.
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

-- ---------------------------------------------------------------------------
-- B-04
-- ---------------------------------------------------------------------------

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
  -- 1. Le policy che usano le funzioni di supporto valgono solo per chi ha fatto
  --    il login. Va fatto prima del REVOKE, altrimenti una lettura anonima di
  --    queste tabelle fallirebbe sul permesso della funzione.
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

  -- 2. Funzioni di supporto: solo utenti autenticati (e service_role).
  FOR f IN
    SELECT pr.oid::regprocedure AS sig
    FROM pg_proc pr JOIN pg_namespace n ON n.oid = pr.pronamespace
    WHERE n.nspname = 'public' AND pr.proname = ANY (v_helpers)
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon', f.sig);
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO authenticated, service_role', f.sig);
  END LOOP;

  -- 3. Limite dei login e blocco email: solo le edge function (service_role).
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

-- ---------------------------------------------------------------------------
-- M-08
-- ---------------------------------------------------------------------------

-- Stessi tipi accettati da src/components/homework/FileUpload.tsx. I file di
-- codice e di Roblox spesso arrivano senza tipo (application/octet-stream) o
-- con un text/* che dipende dal sistema operativo: per questo text/*.
UPDATE storage.buckets
SET file_size_limit = 20971520,
    allowed_mime_types = ARRAY[
      'image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/svg+xml',
      'application/pdf',
      'text/*',
      'application/javascript', 'application/x-javascript', 'application/json',
      'application/x-python', 'application/x-python-code',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'application/zip', 'application/x-zip-compressed',
      'application/x.scratch.sb3',
      'application/xml',
      'application/octet-stream',
      'video/mp4', 'video/webm',
      'audio/mpeg', 'audio/wav', 'audio/x-wav', 'audio/wave'
    ]
WHERE id = 'homework-files';

-- true se chi chiama ha almeno un'iscrizione attiva. Senza argomenti: non
-- rivela niente su altri utenti.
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
