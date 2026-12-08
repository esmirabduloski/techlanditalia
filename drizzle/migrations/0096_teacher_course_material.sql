-- Materiale dei corsi per gli insegnanti.
--
-- Le policy di lessons, lesson_tasks, homework e scheduled_lessons fanno
-- leggere il materiale a un insegnante tramite is_teacher_of_course, che finora
-- guardava solo i gruppi (student_groups). Un corso abilitato dall'admin in
-- teacher_courses compariva nella scheda "Corsi" dell'insegnante, ma lezioni,
-- task e compiti risultavano vuoti finché non gli veniva dato un gruppo.
--
-- Ora is_teacher_of_course vale anche per i corsi in teacher_courses.
-- Le quattro policy che la usano danno solo letture di materiale didattico
-- (nessun dato degli studenti), e teacher_courses lo scrive solo l'admin.
-- CREATE OR REPLACE mantiene i permessi di esecuzione (0094 la riserva ad
-- authenticated).

CREATE OR REPLACE FUNCTION public.is_teacher_of_course(_teacher_id uuid, _course_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.student_groups
    WHERE teacher_id = _teacher_id AND course_id = _course_id
  ) OR EXISTS (
    SELECT 1 FROM public.teacher_courses
    WHERE teacher_id = _teacher_id AND course_id = _course_id
  )
$$;
