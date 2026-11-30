-- Only three email addresses may use the app.
CREATE OR REPLACE FUNCTION public.is_allowed_email(_email text)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
SET search_path = public
AS $$
  SELECT lower(trim(coalesce(_email, ''))) IN ('bala1fatou@gmail.com', '410bala@gmail.com', 'app@balatec.com');
$$;

CREATE OR REPLACE FUNCTION public.current_user_allowed()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
     AND public.is_allowed_email((SELECT u.email FROM auth.users u WHERE u.id = auth.uid()));
$$;

REVOKE ALL ON FUNCTION public.is_allowed_email(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_allowed_email(text) TO authenticated, service_role;
REVOKE ALL ON FUNCTION public.current_user_allowed() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_user_allowed() TO authenticated, service_role;

-- Block account creation (email or Google) and email changes to unlisted addresses.
CREATE OR REPLACE FUNCTION public.enforce_email_allowlist()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.email IS NOT DISTINCT FROM OLD.email THEN
    RETURN NEW;
  END IF;
  IF NOT public.is_allowed_email(NEW.email) THEN
    RAISE EXCEPTION 'Access Denied: This email is not authorized to use this app.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_email_allowlist() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_email_allowlist ON auth.users;
CREATE TRIGGER enforce_email_allowlist
  BEFORE INSERT OR UPDATE OF email ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.enforce_email_allowlist();

-- Restrictive policies: combined with AND on top of the existing space rules.
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['appointments','baby_logs','baby_names','checklist_items','contractions','couple_notes','expenses','glycemia_records','household_invites','household_members','ivf_state','journal_entries','kick_sessions','medical_contacts','pregnancy_logs','profiles','wallet_documents']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "allowlisted emails only" ON public.%I', t);
    EXECUTE format('CREATE POLICY "allowlisted emails only" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.current_user_allowed())) WITH CHECK ((SELECT public.current_user_allowed()))', t);
  END LOOP;
END $$;

DROP POLICY IF EXISTS "media allowlisted emails only" ON storage.objects;
CREATE POLICY "media allowlisted emails only" ON storage.objects
  AS RESTRICTIVE FOR ALL TO authenticated
  USING (bucket_id <> 'media' OR (SELECT public.current_user_allowed()))
  WITH CHECK (bucket_id <> 'media' OR (SELECT public.current_user_allowed()));

-- Partner-invite functions bypass row rules, so they check the allowlist themselves.
CREATE OR REPLACE FUNCTION public.create_household_invite()
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF NOT public.current_user_allowed() THEN RAISE EXCEPTION 'email_not_allowed'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = auth.uid()) THEN
    RAISE EXCEPTION 'already_member';
  END IF;
  DELETE FROM public.household_invites WHERE owner_id = auth.uid() AND used_by IS NULL;
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.household_invites (code, owner_id) VALUES (c, auth.uid());
  RETURN c;
END; $function$;

CREATE OR REPLACE FUNCTION public.accept_household_invite(_code text)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE inv public.household_invites%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF NOT public.current_user_allowed() THEN RAISE EXCEPTION 'email_not_allowed'; END IF;
  SELECT * INTO inv FROM public.household_invites WHERE code = upper(trim(_code)) FOR UPDATE;
  IF NOT FOUND OR inv.used_by IS NOT NULL OR inv.expires_at <= now() THEN RAISE EXCEPTION 'invalid_invite'; END IF;
  IF inv.owner_id = auth.uid() THEN RAISE EXCEPTION 'own_invite'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = auth.uid()) THEN RAISE EXCEPTION 'already_member'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE owner_id = auth.uid()) THEN RAISE EXCEPTION 'has_partners'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = inv.owner_id) THEN RAISE EXCEPTION 'invalid_invite'; END IF;
  INSERT INTO public.household_members (member_id, owner_id) VALUES (auth.uid(), inv.owner_id);
  UPDATE public.household_invites SET used_by = auth.uid(), used_at = now() WHERE code = inv.code;
  RETURN inv.owner_id;
END; $function$;

CREATE OR REPLACE FUNCTION public.get_household_invite(_code text)
 RETURNS TABLE(owner_name text, father_name text, valid boolean)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT p.profile_name, p.father_name,
         (i.used_by IS NULL AND i.expires_at > now() AND i.owner_id <> auth.uid())
  FROM public.household_invites i JOIN public.profiles p ON p.user_id = i.owner_id
  WHERE i.code = upper(trim(_code)) AND auth.uid() IS NOT NULL AND public.current_user_allowed();
$function$;