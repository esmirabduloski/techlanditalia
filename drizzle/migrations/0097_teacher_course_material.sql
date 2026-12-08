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