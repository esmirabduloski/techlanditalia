CREATE OR REPLACE FUNCTION public.caller_may_query(_uid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT auth.uid() IS NULL
      OR _uid = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
$$;
REVOKE EXECUTE ON FUNCTION public.caller_may_query(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.caller_may_query(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT public.caller_may_query(_user_id)
  AND EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role)
  AND (_user_id IS DISTINCT FROM auth.uid() OR public.mfa_ok())
$$;

CREATE OR REPLACE FUNCTION public.get_children_ids(_parent_id uuid)
RETURNS SETOF uuid
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT id FROM public.profiles WHERE parent_id = _parent_id AND public.caller_may_query(_parent_id)
  UNION
  SELECT student_id FROM public.student_guardians WHERE guardian_id = _parent_id AND public.caller_may_query(_parent_id)
$$;

CREATE OR REPLACE FUNCTION public.claim_google_calendar_syncs(p_limit integer DEFAULT 20)
RETURNS SETOF public.google_calendar_connections
LANGUAGE sql SECURITY DEFINER SET search_path = public
AS $$
  UPDATE public.google_calendar_connections c
  SET retry_after = now() + interval '5 minutes'
  WHERE c.teacher_id IN (
    SELECT d.teacher_id FROM public.google_calendar_connections d
    WHERE d.status = 'active'
      AND EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = d.teacher_id)
      AND NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = d.teacher_id AND u.banned_until > now())
      AND (d.dirty_at IS NOT NULL OR d.last_synced_at IS NULL OR d.last_synced_at < now() - interval '1 day')
      AND (d.retry_after IS NULL OR d.retry_after <= now())
    ORDER BY d.dirty_at NULLS LAST, d.last_synced_at NULLS FIRST
    LIMIT greatest(p_limit, 1)
    FOR UPDATE SKIP LOCKED
  )
  RETURNING c.*;
$$;