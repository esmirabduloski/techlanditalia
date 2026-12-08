CREATE OR REPLACE FUNCTION public.caller_may_query(_uid uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT coalesce(auth.role(), '') NOT IN ('anon', 'authenticated')
      OR _uid = auth.uid()
      OR EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = auth.uid() AND role = 'admin')
$$;