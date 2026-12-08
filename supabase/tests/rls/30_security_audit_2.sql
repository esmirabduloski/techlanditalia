-- Correzioni dell'audit M-04, M-05, B-04, M-08 (drizzle/migrations/0094_security_audit_fixes_2.sql).
--   - consume_streak_freeze: né anonimi né utenti la chiamano direttamente;
--   - verify_certificate: al massimo 20 verifiche ogni 10 minuti per IP;
--   - funzioni di supporto: solo con login; limite login e blocco email solo service_role;
--     le policy che le usano valgono per authenticated e le letture anonime non danno errore;
--   - bucket homework-files con limiti; upload solo con un'iscrizione attiva.
-- Mondo di 01_seed.sql: S1..S4 iscritti; P1 genitore di S1 e S2, senza iscrizioni.

CREATE FUNCTION pg_temp.login(_uid uuid) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF _uid IS NULL THEN
    PERFORM set_config('request.jwt.claims', json_build_object('role', 'anon')::text, true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
  ELSE
    PERFORM set_config('request.jwt.claims',
      json_build_object('sub', _uid, 'role', 'authenticated', 'aal', 'aal1')::text, true);
    PERFORM set_config('request.jwt.claim.sub', _uid::text, true);
  END IF;
END $$;

CREATE FUNCTION pg_temp.logout() RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.headers', '', true);
END $$;

-- Esegue _sql come _role (anon, authenticated, service_role): NULL se va, altrimenti l'errore
CREATE FUNCTION pg_temp.error_as(_role text, _uid uuid, _sql text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_temp.login(_uid);
  EXECUTE format('SET LOCAL ROLE %I', _role);
  EXECUTE _sql;
  RESET ROLE;
  PERFORM pg_temp.logout();
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RESET ROLE;
  PERFORM pg_temp.logout();
  RETURN SQLERRM;
END $$;

DO $$
DECLARE
  s1 uuid := '00000000-0000-0000-0000-000000000101';
  p1 uuid := '00000000-0000-0000-0000-000000000201';
  err text;
  b record;
  n int;
  f text;
BEGIN
  -- M-04
  FOREACH f IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    err := pg_temp.error_as(f, CASE WHEN f = 'anon' THEN NULL ELSE p1 END,
      format('SELECT public.consume_streak_freeze(%L, %L, %L, true, NULL, 1)', s1, 'homework', 'test'));
    IF err IS NULL OR err NOT LIKE 'permission denied%' THEN
      RAISE EXCEPTION 'M-04: % può chiamare consume_streak_freeze (%)', f, err;
    END IF;
  END LOOP;

  -- B-04: funzioni di supporto
  err := pg_temp.error_as('anon', NULL, format('SELECT public.is_parent_of(%L, %L)', p1, s1));
  IF err IS NULL OR err NOT LIKE 'permission denied%' THEN
    RAISE EXCEPTION 'B-04: anon può chiamare is_parent_of (%)', err;
  END IF;
  err := pg_temp.error_as('anon', NULL, format('SELECT public.get_children_ids(%L)', p1));
  IF err IS NULL OR err NOT LIKE 'permission denied%' THEN
    RAISE EXCEPTION 'B-04: anon può chiamare get_children_ids (%)', err;
  END IF;
  err := pg_temp.error_as('authenticated', p1, format('SELECT public.is_parent_of(%L, %L)', p1, s1));
  IF err IS NOT NULL THEN
    RAISE EXCEPTION 'B-04: un genitore non può più chiamare is_parent_of (%)', err;
  END IF;
  FOREACH f IN ARRAY ARRAY['anon', 'authenticated'] LOOP
    err := pg_temp.error_as(f, CASE WHEN f = 'anon' THEN NULL ELSE p1 END,
      'SELECT public.is_email_blocked(''x@test.local'')');
    IF err IS NULL OR err NOT LIKE 'permission denied%' THEN
      RAISE EXCEPTION 'B-04: % può chiamare is_email_blocked (%)', f, err;
    END IF;
    err := pg_temp.error_as(f, CASE WHEN f = 'anon' THEN NULL ELSE p1 END,
      'SELECT public.check_login_rate_limit(''x@test.local'')');
    IF err IS NULL OR err NOT LIKE 'permission denied%' THEN
      RAISE EXCEPTION 'B-04: % può chiamare check_login_rate_limit (%)', f, err;
    END IF;
  END LOOP;
  err := pg_temp.error_as('service_role', NULL, 'SELECT public.is_email_blocked(''x@test.local'')');
  IF err IS NOT NULL THEN
    RAISE EXCEPTION 'B-04: service_role non può chiamare is_email_blocked (%)', err;
  END IF;

  -- B-04: nessuna policy per anon/public usa più le funzioni di supporto
  SELECT count(*) INTO n FROM pg_policies
  WHERE schemaname IN ('public', 'storage')
    AND roles && ARRAY['public', 'anon']::name[]
    AND (coalesce(qual, '') || coalesce(with_check, '')) ~
      '\m(get_children_ids|is_parent_of\w*|is_teacher_of\w*|is_enrolled_\w+|is_student_in_group)\s*\(';
  IF n <> 0 THEN RAISE EXCEPTION 'B-04: % policy per anon usano ancora funzioni di supporto', n; END IF;

  -- ...e le letture anonime delle tabelle toccate non falliscono
  FOREACH f IN ARRAY ARRAY['attendance', 'enrollments', 'group_students', 'student_groups',
                           'group_lesson_schedule', 'teacher_courses', 'student_streaks'] LOOP
    err := pg_temp.error_as('anon', NULL, format('SELECT count(*) FROM public.%I', f));
    IF err IS NOT NULL AND err NOT LIKE 'permission denied for table%' THEN
      RAISE EXCEPTION 'B-04: lettura anonima di % fallisce: %', f, err;
    END IF;
  END LOOP;
  err := pg_temp.error_as('anon', NULL, 'SELECT count(*) FROM storage.objects');
  IF err IS NOT NULL THEN RAISE EXCEPTION 'B-04: lettura anonima di storage.objects fallisce: %', err; END IF;

  -- M-05: codici nuovi lunghi
  IF public.new_certificate_code(2026) !~ '^TL-2026-[2-9A-HJ-NP-Z]{10}$' THEN
    RAISE EXCEPTION 'M-05: codice attestato nel formato sbagliato: %', public.new_certificate_code(2026);
  END IF;

  -- M-05: limite per IP su verify_certificate
  DELETE FROM public.rate_limits WHERE endpoint = 'verify_certificate';
  FOR i IN 1..21 LOOP
    PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.7"}', true);
    err := pg_temp.error_as('anon', NULL, 'SELECT count(*) FROM public.verify_certificate(''TL-TEST-NOPE'')');
    IF i <= 20 AND err IS NOT NULL THEN
      RAISE EXCEPTION 'M-05: la verifica % è stata rifiutata: %', i, err;
    END IF;
    IF i = 21 AND (err IS NULL OR err NOT LIKE 'Troppe verifiche%') THEN
      RAISE EXCEPTION 'M-05: la 21ª verifica dallo stesso IP è passata (%)', err;
    END IF;
  END LOOP;
  PERFORM set_config('request.headers', '{"cf-connecting-ip":"203.0.113.8"}', true);
  err := pg_temp.error_as('anon', NULL, 'SELECT count(*) FROM public.verify_certificate(''TL-TEST-NOPE'')');
  IF err IS NOT NULL THEN RAISE EXCEPTION 'M-05: un altro IP è bloccato: %', err; END IF;
  DELETE FROM public.rate_limits WHERE endpoint = 'verify_certificate';

  -- M-08: limiti del bucket
  SELECT * INTO b FROM storage.buckets WHERE id = 'homework-files';
  IF b.file_size_limit IS DISTINCT FROM 20971520 OR b.allowed_mime_types IS NULL
     OR NOT ('application/pdf' = ANY (b.allowed_mime_types))
     OR 'application/x-msdownload' = ANY (b.allowed_mime_types) THEN
    RAISE EXCEPTION 'M-08: limiti di homework-files sbagliati: % %', b.file_size_limit, b.allowed_mime_types;
  END IF;

  -- M-08: upload solo con un'iscrizione attiva, nella propria cartella
  err := pg_temp.error_as('authenticated', s1,
    format('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (%L, %L, %L)',
      'homework-files', s1 || '/compito.pdf', s1));
  IF err IS NOT NULL THEN RAISE EXCEPTION 'M-08: lo studente iscritto non carica: %', err; END IF;
  err := pg_temp.error_as('authenticated', p1,
    format('INSERT INTO storage.objects (bucket_id, name, owner) VALUES (%L, %L, %L)',
      'homework-files', p1 || '/x.exe', p1));
  IF err IS NULL THEN RAISE EXCEPTION 'M-08: un utente senza iscrizioni carica in homework-files'; END IF;
  DELETE FROM storage.objects WHERE bucket_id = 'homework-files' AND name = s1 || '/compito.pdf';

  RAISE NOTICE 'Audit M-04, M-05, B-04, M-08: tutti i casi verificati';
END $$;
