-- Punti degli studenti: un solo calcolo, e il totale non scende mai.
--
-- Prima i punti arrivavano in due modi che si contraddicevano:
--   - lezioni, task e compiti: update_student_points ricalcolava il totale
--     da zero sommando solo quelle tre tabelle;
--   - badge e bonus delle serie (7, 14, 21… presenze o consegne di fila):
--     "total_points = total_points + premio".
-- Il ricalcolo, alla prima attività dopo, cancellava badge e bonus: lo
-- studente vedeva i punti salire e poi scendere. In produzione al 26/11/2026
-- mancavano così 3.165 punti di badge e 3.600 di bonus serie.
-- Scendevano anche:
--   - i punti di un compito, quando il voto era sotto 100 (alla consegna
--     arrivavano subito pieni, alla valutazione si riducevano);
--   - i punti di lezioni, task e compiti eliminati dall'admin (sparivano al
--     ricalcolo successivo);
--   - i punti di un compito valutato, se l'admin ne abbassava il valore.
--
-- Da qui:
--   1. student_points_total() è l'unico calcolo: lezioni + task + compiti +
--      badge + bonus serie + punti tenuti di righe eliminate.
--      recalculate_student_points() lo scrive nel profilo solo se è più alto:
--      il totale non scende mai. Lo chiamano tutti i trigger dei punti.
--   2. Badge: il premio si salva in user_achievements.points_awarded quando
--      lo studente lo ottiene; cambiare o eliminare il badge dopo non toglie
--      niente.
--   3. Compiti: 0 punti finché l'insegnante non valuta, poi
--      premio × voto / 100. Rivalutare o abbassare il premio del compito non
--      toglie i punti già dati a quella consegna.
--   4. Quando sparisce una riga che dava punti (lezione, task o compito
--      eliminati, badge eliminato…), i suoi punti vanno in
--      student_points_kept. Se la riga torna dal cestino si conta lei e non
--      più la copia. Le righe cancellate perché si elimina l'account non
--      passano di qui (l'account ripristinato torna con il suo totale).
--   5. Una volta sola: totale di tutti gli studenti ricalcolato, con i badge
--      e i bonus persi e le righe ancora nel cestino. Nessun totale scende.
--
-- L'admin può ancora correggere total_points a mano dal database: il
-- ricalcolo non lo abbassa, lo rialza solo quando lo studente guadagna altri
-- punti sopra quel valore.

-- ── Punti tenuti di righe eliminate ────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.student_points_kept (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  source_table text NOT NULL CHECK (source_table IN (
    'lesson_progress', 'task_progress', 'homework_submissions', 'user_achievements', 'streak_bonuses')),
  source_id uuid NOT NULL,
  points integer NOT NULL CHECK (points > 0),
  kept_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (source_table, source_id)
);

CREATE INDEX IF NOT EXISTS idx_student_points_kept_student ON public.student_points_kept (student_id);

ALTER TABLE public.student_points_kept ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.student_points_kept FROM anon, authenticated;
GRANT SELECT ON public.student_points_kept TO authenticated;
GRANT ALL ON public.student_points_kept TO service_role;

-- Solo lettura: scrive il trigger keep_deleted_points
DROP POLICY IF EXISTS "Students can view their kept points" ON public.student_points_kept;
CREATE POLICY "Students can view their kept points"
ON public.student_points_kept FOR SELECT TO authenticated
USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Parents can view children kept points" ON public.student_points_kept;
CREATE POLICY "Parents can view children kept points"
ON public.student_points_kept FOR SELECT TO authenticated
USING (public.is_parent_of(auth.uid(), student_id));

DROP POLICY IF EXISTS "Admins can view kept points" ON public.student_points_kept;
CREATE POLICY "Admins can view kept points"
ON public.student_points_kept FOR SELECT TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- ── Premio dei badge fissato quando si ottiene ─────────────────────────────
ALTER TABLE public.user_achievements
  ADD COLUMN IF NOT EXISTS points_awarded integer NOT NULL DEFAULT 0;

UPDATE public.user_achievements ua
SET points_awarded = b.points_reward
FROM public.badges b
WHERE b.id = ua.badge_id AND ua.points_awarded = 0 AND b.points_reward > 0;

CREATE OR REPLACE FUNCTION public.set_achievement_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  SELECT GREATEST(COALESCE(points_reward, 0), 0) INTO NEW.points_awarded
  FROM public.badges WHERE id = NEW.badge_id;
  NEW.points_awarded := COALESCE(NEW.points_awarded, 0);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.set_achievement_points() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS set_achievement_points ON public.user_achievements;
CREATE TRIGGER set_achievement_points
BEFORE INSERT ON public.user_achievements
FOR EACH ROW EXECUTE FUNCTION public.set_achievement_points();

-- ── Il calcolo ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.student_points_total(_student uuid)
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
      COALESCE((SELECT SUM(points_earned) FROM public.lesson_progress WHERE student_id = _student), 0)
    + COALESCE((SELECT SUM(points_earned) FROM public.task_progress WHERE student_id = _student), 0)
    + COALESCE((SELECT SUM(points_earned) FROM public.homework_submissions WHERE student_id = _student), 0)
    + COALESCE((SELECT SUM(points_awarded) FROM public.user_achievements WHERE user_id = _student), 0)
    + COALESCE((SELECT SUM(points_awarded) FROM public.streak_bonuses WHERE student_id = _student), 0)
    + COALESCE((
        SELECT SUM(k.points) FROM public.student_points_kept k
        WHERE k.student_id = _student
          -- La riga è tornata dal cestino: si conta già lei
          AND NOT CASE k.source_table
            WHEN 'lesson_progress' THEN EXISTS (SELECT 1 FROM public.lesson_progress r WHERE r.id = k.source_id)
            WHEN 'task_progress' THEN EXISTS (SELECT 1 FROM public.task_progress r WHERE r.id = k.source_id)
            WHEN 'homework_submissions' THEN EXISTS (SELECT 1 FROM public.homework_submissions r WHERE r.id = k.source_id)
            WHEN 'user_achievements' THEN EXISTS (SELECT 1 FROM public.user_achievements r WHERE r.id = k.source_id)
            WHEN 'streak_bonuses' THEN EXISTS (SELECT 1 FROM public.streak_bonuses r WHERE r.id = k.source_id)
            ELSE false
          END
      ), 0)
  )::integer;
$$;
REVOKE ALL ON FUNCTION public.student_points_total(uuid) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.recalculate_student_points(_student uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _total integer := public.student_points_total(_student);
BEGIN
  -- Solo verso l'alto: il totale non scende mai
  UPDATE public.profiles
  SET total_points = _total
  WHERE id = _student AND total_points < _total;
END;
$$;
REVOKE ALL ON FUNCTION public.recalculate_student_points(uuid) FROM PUBLIC, anon, authenticated;

-- Trigger di lesson_progress, task_progress e homework_submissions
CREATE OR REPLACE FUNCTION public.update_student_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM public.recalculate_student_points(NEW.student_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.update_student_points() FROM PUBLIC, anon, authenticated;

-- ── Righe eliminate: i punti restano ───────────────────────────────────────
CREATE OR REPLACE FUNCTION public.keep_deleted_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _old jsonb := to_jsonb(OLD);
  _student uuid := COALESCE(_old ->> 'student_id', _old ->> 'user_id')::uuid;
  _points integer := COALESCE(_old ->> 'points_earned', _old ->> 'points_awarded', '0')::integer;
BEGIN
  -- Si elimina l'account: i punti se ne vanno con lui
  IF _points <= 0 OR NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _student) THEN
    RETURN OLD;
  END IF;

  INSERT INTO public.student_points_kept (student_id, source_table, source_id, points)
  VALUES (_student, TG_TABLE_NAME, OLD.id, _points)
  ON CONFLICT (source_table, source_id) DO UPDATE SET points = EXCLUDED.points, kept_at = now();

  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.keep_deleted_points() FROM PUBLIC, anon, authenticated;

DO $$
DECLARE _t text;
BEGIN
  FOREACH _t IN ARRAY ARRAY['lesson_progress', 'task_progress', 'homework_submissions', 'user_achievements', 'streak_bonuses'] LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS keep_deleted_points ON public.%I', _t);
    EXECUTE format('CREATE TRIGGER keep_deleted_points AFTER DELETE ON public.%I '
                   'FOR EACH ROW EXECUTE FUNCTION public.keep_deleted_points()', _t);
  END LOOP;
END $$;

-- Ripristino dal cestino: restore_trash_batch reinserisce le righe a trigger
-- spenti e alla fine cancella il batch da trash_items. Lì le righe tornate
-- tolgono la loro copia dai punti tenuti (il database torna com'era). Quando
-- invece il cestino si svuota la riga non c'è e la copia resta.
CREATE OR REPLACE FUNCTION public.forget_restored_kept_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.table_name IN ('lesson_progress', 'task_progress', 'homework_submissions', 'user_achievements', 'streak_bonuses') THEN
    DELETE FROM public.student_points_kept k
    WHERE k.source_table = OLD.table_name
      AND k.source_id = (OLD.row_data ->> 'id')::uuid
      AND CASE OLD.table_name
        WHEN 'lesson_progress' THEN EXISTS (SELECT 1 FROM public.lesson_progress r WHERE r.id = k.source_id)
        WHEN 'task_progress' THEN EXISTS (SELECT 1 FROM public.task_progress r WHERE r.id = k.source_id)
        WHEN 'homework_submissions' THEN EXISTS (SELECT 1 FROM public.homework_submissions r WHERE r.id = k.source_id)
        WHEN 'user_achievements' THEN EXISTS (SELECT 1 FROM public.user_achievements r WHERE r.id = k.source_id)
        WHEN 'streak_bonuses' THEN EXISTS (SELECT 1 FROM public.streak_bonuses r WHERE r.id = k.source_id)
      END;
  END IF;
  RETURN OLD;
END;
$$;
REVOKE ALL ON FUNCTION public.forget_restored_kept_points() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS forget_restored_kept_points ON public.trash_items;
CREATE TRIGGER forget_restored_kept_points
AFTER DELETE ON public.trash_items
FOR EACH ROW EXECUTE FUNCTION public.forget_restored_kept_points();

-- ── Compiti: punti alla valutazione, mai tolti ─────────────────────────────
-- Un solo trigger per INSERT e UPDATE (prima set_homework_points, che girava
-- dopo, rimetteva i punti pieni a ogni consegna).
DROP TRIGGER IF EXISTS set_homework_points ON public.homework_submissions;

CREATE OR REPLACE FUNCTION public.calculate_graded_homework_points()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _reward integer;
  _points integer := 0;
BEGIN
  SELECT GREATEST(COALESCE(points_reward, 0), 0) INTO _reward
  FROM public.homework WHERE id = NEW.homework_id;

  IF NEW.grade IS NOT NULL THEN
    _points := ROUND((COALESCE(_reward, 0) * LEAST(GREATEST(NEW.grade, 0), 100)::numeric) / 100);
  ELSIF NEW.status = 'approved' THEN
    _points := COALESCE(_reward, 0);
  END IF;

  -- Il valore mandato dal client non conta mai
  IF TG_OP = 'INSERT' THEN
    NEW.points_earned := _points;
  ELSE
    NEW.points_earned := GREATEST(COALESCE(OLD.points_earned, 0), _points);
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.calculate_graded_homework_points() FROM PUBLIC, anon, authenticated;

-- ── Badge: senza "+ premio", poi il ricalcolo ──────────────────────────────
-- Come prima per i requisiti; il traguardo "punti" usa il totale aggiornato.
CREATE OR REPLACE FUNCTION public.check_and_award_badges()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  badge_record RECORD;
  student_lessons_count INTEGER;
  student_homework_count INTEGER;
  student_tasks_count INTEGER;
  student_points INTEGER;
  course_lessons_count INTEGER;
  student_course_lessons INTEGER;
  earned BOOLEAN;
BEGIN
  SELECT COUNT(*) INTO student_lessons_count
  FROM lesson_progress WHERE student_id = NEW.student_id;

  SELECT COUNT(*) INTO student_homework_count
  FROM homework_submissions WHERE student_id = NEW.student_id AND status = 'graded';

  SELECT COUNT(*) INTO student_tasks_count
  FROM task_progress WHERE student_id = NEW.student_id;

  SELECT GREATEST(COALESCE(p.total_points, 0), public.student_points_total(NEW.student_id))
  INTO student_points
  FROM profiles p WHERE p.id = NEW.student_id;

  FOR badge_record IN SELECT * FROM badges LOOP
    IF EXISTS (SELECT 1 FROM user_achievements WHERE user_id = NEW.student_id AND badge_id = badge_record.id) THEN
      CONTINUE;
    END IF;

    earned := false;
    IF badge_record.requirement_type = 'lessons_completed' THEN
      IF badge_record.requirement_course_id IS NOT NULL THEN
        SELECT COUNT(*) INTO student_course_lessons
        FROM lesson_progress lp
        JOIN lessons l ON l.id = lp.lesson_id
        WHERE lp.student_id = NEW.student_id AND l.course_id = badge_record.requirement_course_id;
        earned := student_course_lessons >= badge_record.requirement_value;
      ELSE
        earned := student_lessons_count >= badge_record.requirement_value;
      END IF;
    ELSIF badge_record.requirement_type = 'homework_completed' THEN
      earned := student_homework_count >= badge_record.requirement_value;
    ELSIF badge_record.requirement_type = 'tasks_completed' THEN
      earned := student_tasks_count >= badge_record.requirement_value;
    ELSIF badge_record.requirement_type = 'points_earned' THEN
      earned := student_points >= badge_record.requirement_value;
    ELSIF badge_record.requirement_type = 'course_completed' THEN
      IF badge_record.requirement_course_id IS NOT NULL THEN
        SELECT total_lessons INTO course_lessons_count FROM courses WHERE id = badge_record.requirement_course_id;
        SELECT COUNT(*) INTO student_course_lessons
        FROM lesson_progress lp
        JOIN lessons l ON l.id = lp.lesson_id
        WHERE lp.student_id = NEW.student_id AND l.course_id = badge_record.requirement_course_id;
        earned := student_course_lessons >= course_lessons_count;
      END IF;
    END IF;

    IF earned THEN
      INSERT INTO user_achievements (user_id, badge_id) VALUES (NEW.student_id, badge_record.id)
      ON CONFLICT (user_id, badge_id) DO NOTHING;
    END IF;
  END LOOP;

  PERFORM public.recalculate_student_points(NEW.student_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_and_award_badges() FROM PUBLIC, anon, authenticated;

-- ── Bonus serie: senza "+ premio", poi il ricalcolo ────────────────────────
CREATE OR REPLACE FUNCTION public.check_streak_bonuses()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  current_homework_streak INTEGER;
  current_attendance_streak INTEGER;
  v_milestone INTEGER;
  bonus_points INTEGER;
  milestones INTEGER[] := ARRAY[7, 14, 21, 28, 32];
BEGIN
  SELECT homework_streak, attendance_streak
  INTO current_homework_streak, current_attendance_streak
  FROM student_streaks
  WHERE student_id = NEW.student_id;

  FOREACH v_milestone IN ARRAY milestones LOOP
    bonus_points := CASE v_milestone
      WHEN 7 THEN 100 WHEN 14 THEN 200 WHEN 21 THEN 300 WHEN 28 THEN 400 WHEN 32 THEN 500 ELSE 0
    END;
    IF current_homework_streak >= v_milestone THEN
      INSERT INTO streak_bonuses (student_id, streak_type, milestone, points_awarded)
      VALUES (NEW.student_id, 'homework', v_milestone, bonus_points)
      ON CONFLICT (student_id, streak_type, milestone) DO NOTHING;
    END IF;
    IF current_attendance_streak >= v_milestone THEN
      INSERT INTO streak_bonuses (student_id, streak_type, milestone, points_awarded)
      VALUES (NEW.student_id, 'attendance', v_milestone, bonus_points)
      ON CONFLICT (student_id, streak_type, milestone) DO NOTHING;
    END IF;
  END LOOP;

  PERFORM public.recalculate_student_points(NEW.student_id);
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.check_streak_bonuses() FROM PUBLIC, anon, authenticated;

-- ── Una volta sola: i punti persi ritornano ────────────────────────────────
-- Righe che davano punti e sono ancora nel cestino (eliminate negli ultimi
-- 30 giorni): i loro punti restano allo studente.
INSERT INTO public.student_points_kept (student_id, source_table, source_id, points, kept_at)
SELECT DISTINCT ON (t.table_name, (t.row_data ->> 'id'))
       COALESCE(t.row_data ->> 'student_id', t.row_data ->> 'user_id')::uuid,
       t.table_name,
       (t.row_data ->> 'id')::uuid,
       COALESCE(t.row_data ->> 'points_earned', t.row_data ->> 'points_awarded')::integer,
       t.deleted_at
FROM public.trash_items t
WHERE t.table_name IN ('lesson_progress', 'task_progress', 'homework_submissions', 'streak_bonuses')
  AND COALESCE(t.row_data ->> 'points_earned', t.row_data ->> 'points_awarded', '0')::integer > 0
  AND EXISTS (SELECT 1 FROM public.profiles p
              WHERE p.id = COALESCE(t.row_data ->> 'student_id', t.row_data ->> 'user_id')::uuid)
  -- Gli account eliminati tornano dal cestino con i loro punti
  AND NOT EXISTS (SELECT 1 FROM public.account_trash a WHERE a.batch_id = t.batch_id)
ORDER BY t.table_name, (t.row_data ->> 'id'), t.deleted_at DESC
ON CONFLICT (source_table, source_id) DO NOTHING;

-- Il ricalcolo per tutti: sale chi aveva perso punti, nessuno scende
UPDATE public.profiles p
SET total_points = s.total
FROM (SELECT id, public.student_points_total(id) AS total FROM public.profiles) s
WHERE s.id = p.id AND p.total_points < s.total;

SELECT public.ensure_mfa_policies();
SELECT public.ensure_trash_triggers();
