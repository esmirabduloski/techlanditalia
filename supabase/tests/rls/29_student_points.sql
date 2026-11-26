-- Punti degli studenti (drizzle/migrations/0090_student_points_never_decrease.sql).
-- Gira come supabase_admin su uno studente nuovo (S9) iscritto al corso C1:
--   - badge e bonus delle serie restano nel totale dopo le attività successive;
--   - un compito dà punti solo alla valutazione e una rivalutazione non li toglie;
--   - eliminare task, lezioni, compiti o badge non toglie punti;
--   - il ripristino dal cestino non conta due volte gli stessi punti;
--   - il client non sceglie i punti di una consegna;
--   - eliminando l'account non restano punti tenuti.
-- Alla fine S9 viene eliminato: i file dopo questo non lo vedono.

CREATE FUNCTION pg_temp.pts() RETURNS int LANGUAGE sql AS
$$ SELECT total_points FROM public.profiles WHERE id = '00000000-0000-0000-0000-000000000109' $$;

CREATE FUNCTION pg_temp.expect(_what text, _expected int) RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  IF pg_temp.pts() IS DISTINCT FROM _expected THEN
    RAISE EXCEPTION 'punti: %: attesi %, invece %', _what, _expected, pg_temp.pts();
  END IF;
END $$;

-- Come 20_trash.sql: un comando come l'utente, in un batch del cestino a sé
CREATE FUNCTION pg_temp.run_as(_uid uuid, _aal text, _sql text) RETURNS text LANGUAGE plpgsql AS $$
BEGIN
  PERFORM set_config('techland.trash_batch', '', true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', _uid, 'role', 'authenticated', 'aal', _aal)::text, true);
  PERFORM set_config('request.jwt.claim.sub', _uid::text, true);
  SET LOCAL ROLE authenticated;
  EXECUTE _sql;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('techland.trash_batch', '', true);
  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('techland.trash_batch', '', true);
  RETURN SQLERRM;
END $$;

DO $$
DECLARE
  s9 constant uuid := '00000000-0000-0000-0000-000000000109';
  t1 constant uuid := '00000000-0000-0000-0000-000000000301';
  adm constant uuid := '00000000-0000-0000-0000-000000000901';
  c1 constant uuid := '00000000-0000-0000-0000-00000000c001';
  la constant uuid := '00000000-0000-0000-0000-00000000e091';  -- lezione A, 50 punti
  lb constant uuid := '00000000-0000-0000-0000-00000000e092';  -- lezione B, 50 punti
  lc constant uuid := '00000000-0000-0000-0000-00000000e093';  -- lezione C, 40 punti
  ta constant uuid := '00000000-0000-0000-0000-00000000f091';  -- task della lezione A, 10 punti
  tb constant uuid := '00000000-0000-0000-0000-00000000f092';  -- task della lezione B, 10 punti
  tc constant uuid := '00000000-0000-0000-0000-00000000f093';  -- task della lezione B, 10 punti
  ha constant uuid := '00000000-0000-0000-0000-00000000d091';  -- compito della lezione A, 20 punti
  hb constant uuid := '00000000-0000-0000-0000-00000000d092';  -- compito della lezione B, 40 punti
  b_lesson constant uuid := '00000000-0000-0000-0000-0000000ba091';
  b_tasks constant uuid := '00000000-0000-0000-0000-0000000ba092';
  err text;
  batch uuid;
  n int;
BEGIN
  INSERT INTO auth.users (instance_id, id, aud, role, email, raw_user_meta_data, created_at, updated_at)
  VALUES ('00000000-0000-0000-0000-000000000000', s9, 'authenticated', 'authenticated',
          's9@test.local', '{"full_name":"Alunno S9"}', now(), now());
  INSERT INTO public.enrollments (student_id, course_id, status) VALUES (s9, c1, 'active');
  INSERT INTO public.lessons (id, course_id, lesson_number, title, points_reward) VALUES
    (la, c1, 91, 'Punti A', 50), (lb, c1, 92, 'Punti B', 50), (lc, c1, 93, 'Punti C', 40);
  INSERT INTO public.lesson_tasks (id, lesson_id, title, points_reward, task_number) VALUES
    (ta, la, 'Task A', 10, 1), (tb, lb, 'Task B', 10, 1), (tc, lb, 'Task C', 10, 2);
  INSERT INTO public.homework (id, lesson_id, title, points_reward) VALUES
    (ha, la, 'Compito A', 20), (hb, lb, 'Compito B', 40);
  -- Solo i badge di questo file: quelli del seed non scattano per S9
  INSERT INTO public.badges (id, name, description, requirement_type, requirement_value, requirement_course_id, points_reward) VALUES
    (b_lesson, 'Prima lezione S9', 'x', 'lessons_completed', 1, c1, 30),
    (b_tasks, 'Tre task S9', 'x', 'tasks_completed', 3, NULL, 25);
  -- I badge generici del seed, se ci sono, non devono contare: niente premio
  UPDATE public.badges SET points_reward = 0 WHERE id NOT IN (b_lesson, b_tasks);
  PERFORM pg_temp.expect('studente nuovo', 0);

  -- Badge: il premio resta anche dopo le attività successive
  INSERT INTO public.lesson_progress (student_id, lesson_id) VALUES (s9, la);
  PERFORM pg_temp.expect('lezione A (50) + badge prima lezione (30)', 80);
  INSERT INTO public.task_progress (student_id, task_id) VALUES (s9, ta);
  PERFORM pg_temp.expect('+ task A (10): il badge resta', 90);

  -- Bonus presenze: arriva e resta
  INSERT INTO public.student_streaks (student_id, attendance_streak) VALUES (s9, 7);
  PERFORM pg_temp.expect('+ bonus 7 presenze (100)', 190);
  INSERT INTO public.task_progress (student_id, task_id) VALUES (s9, tb);
  PERFORM pg_temp.expect('+ task B (10): il bonus resta', 200);

  -- Compito: 0 punti in attesa, poi dal voto; rivalutare non toglie
  UPDATE public.student_streaks SET homework_streak = 6, last_homework_date = now() - interval '7 days' WHERE student_id = s9;
  INSERT INTO public.homework_submissions (homework_id, student_id, status, notes, points_earned)
  VALUES (ha, s9, 'pending', 'print(1)', 999);
  IF (SELECT homework_streak FROM public.student_streaks WHERE student_id = s9) <> 7 THEN
    RAISE EXCEPTION 'punti: la consegna non porta la serie compiti a 7';
  END IF;
  PERFORM pg_temp.expect('consegna in attesa (0, non i 999 del client) + bonus 7 compiti (100)', 300);
  UPDATE public.homework_submissions SET status = 'graded', grade = 60 WHERE student_id = s9 AND homework_id = ha;
  PERFORM pg_temp.expect('+ compito A valutato 60/100 (12)', 312);
  UPDATE public.homework_submissions SET grade = 20 WHERE student_id = s9 AND homework_id = ha;
  PERFORM pg_temp.expect('voto corretto a 20: i punti non scendono', 312);
  UPDATE public.homework_submissions SET grade = 100 WHERE student_id = s9 AND homework_id = ha;
  PERFORM pg_temp.expect('voto corretto a 100: salgono (+8)', 320);
  UPDATE public.homework_submissions SET points_earned = 0, teacher_feedback = 'x' WHERE student_id = s9 AND homework_id = ha;
  IF (SELECT points_earned FROM public.homework_submissions WHERE student_id = s9 AND homework_id = ha) <> 20 THEN
    RAISE EXCEPTION 'punti: il client azzera i punti di una consegna';
  END IF;
  UPDATE public.homework SET points_reward = 5 WHERE id = ha;
  UPDATE public.homework_submissions SET teacher_feedback = 'bravo' WHERE student_id = s9 AND homework_id = ha;
  PERFORM pg_temp.expect('premio del compito abbassato: i punti restano', 320);

  -- Terzo task: badge "tre task" (+25)
  INSERT INTO public.task_progress (student_id, task_id) VALUES (s9, tc);
  PERFORM pg_temp.expect('+ task C (10) + badge tre task (25)', 355);

  -- Badge cambiato o eliminato: i punti restano
  UPDATE public.badges SET points_reward = 1 WHERE id = b_lesson;
  INSERT INTO public.lesson_progress (student_id, lesson_id) VALUES (s9, lc);
  PERFORM pg_temp.expect('premio del badge cambiato, + lezione C (40)', 395);
  DELETE FROM public.badges WHERE id = b_tasks;
  PERFORM public.recalculate_student_points(s9);
  PERFORM pg_temp.expect('badge eliminato e ricalcolo', 395);

  -- L'admin elimina un task fatto, poi l'alunno fa altro: i punti restano
  err := pg_temp.run_as(adm, 'aal2', format('DELETE FROM public.lesson_tasks WHERE id = %L', ta));
  IF err IS NOT NULL THEN RAISE EXCEPTION 'punti: l''admin non elimina il task: %', err; END IF;
  INSERT INTO public.lesson_progress (student_id, lesson_id) VALUES (s9, lb);
  PERFORM pg_temp.expect('task A eliminato, + lezione B (50)', 445);

  -- L'admin elimina la lezione A (con compito valutato): i punti restano
  err := pg_temp.run_as(adm, 'aal2', format('DELETE FROM public.lessons WHERE id = %L', la));
  IF err IS NOT NULL THEN RAISE EXCEPTION 'punti: l''admin non elimina la lezione: %', err; END IF;
  INSERT INTO public.homework_submissions (homework_id, student_id, status, notes) VALUES (hb, s9, 'pending', 'x');
  UPDATE public.homework_submissions SET status = 'graded', grade = 50 WHERE student_id = s9 AND homework_id = hb;
  PERFORM pg_temp.expect('lezione A eliminata, + compito B 50/100 (20)', 465);

  -- Ripristino dal cestino: niente punti doppi
  SELECT t.batch_id INTO batch FROM public.trash_items t
  WHERE t.table_name = 'lessons' AND t.row_data ->> 'id' = la::text;
  err := pg_temp.run_as(adm, 'aal2', format('SELECT public.restore_trash_batch(%L)', batch));
  IF err IS NOT NULL THEN RAISE EXCEPTION 'punti: la lezione A non torna dal cestino: %', err; END IF;
  IF public.student_points_total(s9) <> 465 THEN
    RAISE EXCEPTION 'punti: dopo il ripristino il calcolo conta due volte (%)', public.student_points_total(s9);
  END IF;
  PERFORM pg_temp.expect('lezione A ripristinata', 465);
  SELECT count(*) INTO n FROM public.student_points_kept WHERE student_id = s9;
  IF n <> 2 THEN  -- restano solo task A e badge tre task, eliminati per sempre
    RAISE EXCEPTION 'punti: dopo il ripristino % punti tenuti invece di 2', n;
  END IF;

  -- Il totale corretto a mano dall'admin non viene abbassato dal ricalcolo
  UPDATE public.profiles SET total_points = 1000 WHERE id = s9;
  PERFORM public.recalculate_student_points(s9);
  PERFORM pg_temp.expect('totale corretto a mano', 1000);

  -- Nessuno scrive i punti tenuti dal client
  IF has_table_privilege('authenticated', 'public.student_points_kept', 'INSERT')
     OR has_table_privilege('authenticated', 'public.student_points_kept', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.student_points_kept', 'DELETE') THEN
    RAISE EXCEPTION 'punti: student_points_kept scrivibile dal client';
  END IF;
  IF has_function_privilege('authenticated', 'public.recalculate_student_points(uuid)', 'EXECUTE') THEN
    RAISE EXCEPTION 'punti: recalculate_student_points eseguibile dal client';
  END IF;

  -- Eliminando l'account non resta niente
  DELETE FROM public.profiles WHERE id = s9;
  SELECT count(*) INTO n FROM public.student_points_kept WHERE student_id = s9;
  IF n <> 0 THEN RAISE EXCEPTION 'punti: restano % punti tenuti di un account eliminato', n; END IF;
  DELETE FROM auth.users WHERE id = s9;
  DELETE FROM public.lessons WHERE id IN (la, lb, lc);
  DELETE FROM public.badges WHERE id = b_lesson;

  RAISE NOTICE 'Punti degli studenti: non scendono mai';
END $$;
