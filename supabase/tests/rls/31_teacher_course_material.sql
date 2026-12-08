-- Materiale dei corsi per gli insegnanti (drizzle/migrations/0095_teacher_course_material.sql).
--   - corso abilitato dall'admin (teacher_courses) senza gruppi: l'insegnante legge
--     lezioni, task, compiti e calendario del corso;
--   - corso di un suo gruppo senza abilitazione: come prima, li legge;
--   - un altro insegnante, né abilitato né con gruppi, non legge niente;
--   - il materiale resta in sola lettura.
-- Mondo di 01_seed.sql: T1 (C1, gruppo G1), T2 (C2, gruppo G2).

CREATE FUNCTION pg_temp.count_as(_uid uuid, _sql text) RETURNS int LANGUAGE plpgsql AS $$
DECLARE n int;
BEGIN
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', _uid, 'role', 'authenticated', 'aal', 'aal2')::text, true);
  PERFORM set_config('request.jwt.claim.sub', _uid::text, true);
  SET LOCAL ROLE authenticated;
  EXECUTE _sql INTO n;
  RESET ROLE;
  PERFORM set_config('request.jwt.claims', '', true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  RETURN n;
END $$;

DO $$
DECLARE
  t1 constant uuid := '00000000-0000-0000-0000-000000000301';
  t2 constant uuid := '00000000-0000-0000-0000-000000000302';
  c3 uuid := gen_random_uuid();
  c4 uuid := gen_random_uuid();
  l3 uuid := gen_random_uuid();
  l4 uuid := gen_random_uuid();
  q text;
  n int;
BEGIN
  INSERT INTO public.courses (id, slug, title, is_visible) VALUES
    (c3, 'test-c3', 'Corso C3', true),
    (c4, 'test-c4', 'Corso C4', true);
  INSERT INTO public.lessons (id, course_id, lesson_number, title) VALUES
    (l3, c3, 1, 'Lezione C3'),
    (l4, c4, 1, 'Lezione C4');
  INSERT INTO public.lesson_tasks (lesson_id, task_number, title) VALUES (l3, 1, 'Task C3'), (l4, 1, 'Task C4');
  INSERT INTO public.homework (lesson_id, title) VALUES (l3, 'Compito C3'), (l4, 'Compito C4');
  INSERT INTO public.scheduled_lessons (course_id, lesson_date, title) VALUES
    (c3, current_date, 'Programmata C3'), (c4, current_date, 'Programmata C4');

  -- C3: abilitato a T1 dall'admin, nessun gruppo
  INSERT INTO public.teacher_courses (teacher_id, course_id) VALUES (t1, c3);
  -- C4: gruppo di T2, nessuna abilitazione
  INSERT INTO public.student_groups (title, course_id, teacher_id, status, start_date, lesson_days, lesson_time)
    VALUES ('Gruppo C4', c4, t2, 'active', current_date, '{5}', '16:00');

  FOREACH q IN ARRAY ARRAY[
    format('SELECT count(*) FROM public.lessons WHERE course_id = %L', c3),
    format('SELECT count(*) FROM public.lesson_tasks WHERE lesson_id = %L', l3),
    format('SELECT count(*) FROM public.homework WHERE lesson_id = %L', l3),
    format('SELECT count(*) FROM public.scheduled_lessons WHERE course_id = %L', c3)
  ] LOOP
    IF pg_temp.count_as(t1, q) <> 1 THEN
      RAISE EXCEPTION 'materiale: T1 non legge il corso abilitato C3 (%)', q;
    END IF;
    IF pg_temp.count_as(t2, q) <> 0 THEN
      RAISE EXCEPTION 'materiale: T2 legge C3 senza abilitazione né gruppi (%)', q;
    END IF;
  END LOOP;

  FOREACH q IN ARRAY ARRAY[
    format('SELECT count(*) FROM public.lessons WHERE course_id = %L', c4),
    format('SELECT count(*) FROM public.lesson_tasks WHERE lesson_id = %L', l4),
    format('SELECT count(*) FROM public.homework WHERE lesson_id = %L', l4)
  ] LOOP
    IF pg_temp.count_as(t2, q) <> 1 THEN
      RAISE EXCEPTION 'materiale: T2 non legge il corso del suo gruppo C4 (%)', q;
    END IF;
    IF pg_temp.count_as(t1, q) <> 0 THEN
      RAISE EXCEPTION 'materiale: T1 legge C4 senza abilitazione né gruppi (%)', q;
    END IF;
  END LOOP;

  -- Sola lettura: T1 non modifica la lezione del corso abilitato
  n := pg_temp.count_as(t1, format(
    'WITH u AS (UPDATE public.lessons SET title = %L WHERE id = %L RETURNING 1) SELECT count(*) FROM u', 'X', l3));
  IF n <> 0 THEN
    RAISE EXCEPTION 'materiale: T1 ha modificato una lezione';
  END IF;

  RAISE NOTICE 'Materiale dei corsi per gli insegnanti: OK';
END $$;
