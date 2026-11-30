-- Shared family space: a partner joins the owner's space and reads/writes the same records.
CREATE TABLE public.household_members (
  member_id uuid PRIMARY KEY,
  owner_id uuid NOT NULL,
  joined_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT household_not_self CHECK (member_id <> owner_id)
);
CREATE INDEX household_members_owner_idx ON public.household_members (owner_id);
GRANT SELECT, DELETE ON public.household_members TO authenticated;
GRANT ALL ON public.household_members TO service_role;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "see own household" ON public.household_members FOR SELECT TO authenticated
  USING (auth.uid() = owner_id OR auth.uid() = member_id);
CREATE POLICY "leave or remove partner" ON public.household_members FOR DELETE TO authenticated
  USING (auth.uid() = owner_id OR auth.uid() = member_id);

CREATE TABLE public.household_invites (
  code text PRIMARY KEY,
  owner_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  used_by uuid,
  used_at timestamptz
);
CREATE INDEX household_invites_owner_idx ON public.household_invites (owner_id);
GRANT SELECT, DELETE ON public.household_invites TO authenticated;
GRANT ALL ON public.household_invites TO service_role;
ALTER TABLE public.household_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "owner sees invites" ON public.household_invites FOR SELECT TO authenticated USING (auth.uid() = owner_id);
CREATE POLICY "owner deletes invites" ON public.household_invites FOR DELETE TO authenticated USING (auth.uid() = owner_id);

-- Whose space the caller works in: the owner they joined, otherwise themselves.
CREATE OR REPLACE FUNCTION public.current_space_owner()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE((SELECT owner_id FROM public.household_members WHERE member_id = auth.uid()), auth.uid());
$$;
REVOKE ALL ON FUNCTION public.current_space_owner() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_space_owner() TO authenticated, service_role;

-- New rows written by the caller land in their shared space.
CREATE OR REPLACE FUNCTION public.assign_space_owner()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND (NEW.user_id IS NULL OR NEW.user_id = auth.uid()) THEN
    NEW.user_id := public.current_space_owner();
  END IF;
  RETURN NEW;
END; $$;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pregnancy_logs','kick_sessions','baby_logs','journal_entries','appointments','checklist_items','medical_contacts','expenses','wallet_documents','glycemia_records','contractions','baby_names','couple_notes','ivf_state']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS "own rows select" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "own rows insert" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "own rows update" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "own rows delete" ON public.%I', t);
    EXECUTE format('CREATE POLICY "space rows select" ON public.%I FOR SELECT TO authenticated USING (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows update" ON public.%I FOR UPDATE TO authenticated USING (user_id = public.current_space_owner()) WITH CHECK (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows delete" ON public.%I FOR DELETE TO authenticated USING (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.assign_space_owner()', t || '_space_owner', t);
  END LOOP;
END $$;

-- Profiles: everyone keeps their own; partners also read/update the shared space profile
-- (pregnancy dates, names, palette), and owners can read their partners' basic profile.
DROP POLICY IF EXISTS "own profile select" ON public.profiles;
DROP POLICY IF EXISTS "own profile update" ON public.profiles;
CREATE POLICY "profile select" ON public.profiles FOR SELECT TO authenticated USING (
  auth.uid() = user_id
  OR user_id = public.current_space_owner()
  OR EXISTS (SELECT 1 FROM public.household_members m WHERE m.owner_id = auth.uid() AND m.member_id = profiles.user_id)
);
CREATE POLICY "profile update" ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR user_id = public.current_space_owner())
  WITH CHECK (auth.uid() = user_id OR user_id = public.current_space_owner());

-- Files: stored under <space owner id>/..., shared within the space.
DROP POLICY IF EXISTS "own files select" ON storage.objects;
DROP POLICY IF EXISTS "own files insert" ON storage.objects;
DROP POLICY IF EXISTS "own files update" ON storage.objects;
DROP POLICY IF EXISTS "own files delete" ON storage.objects;
CREATE POLICY "space files select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = public.current_space_owner()::text);
CREATE POLICY "space files insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = public.current_space_owner()::text);
CREATE POLICY "space files update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = public.current_space_owner()::text);
CREATE POLICY "space files delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = public.current_space_owner()::text);

-- Owner creates a one-time invite code (valid 7 days).
CREATE OR REPLACE FUNCTION public.create_household_invite()
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE c text;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = auth.uid()) THEN
    RAISE EXCEPTION 'already_member';
  END IF;
  DELETE FROM public.household_invites WHERE owner_id = auth.uid() AND used_by IS NULL;
  c := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));
  INSERT INTO public.household_invites (code, owner_id) VALUES (c, auth.uid());
  RETURN c;
END; $$;

-- Who invited me? (only for a valid, unused code)
CREATE OR REPLACE FUNCTION public.get_household_invite(_code text)
RETURNS TABLE (owner_name text, father_name text, valid boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT p.profile_name, p.father_name,
         (i.used_by IS NULL AND i.expires_at > now() AND i.owner_id <> auth.uid())
  FROM public.household_invites i JOIN public.profiles p ON p.user_id = i.owner_id
  WHERE i.code = upper(trim(_code)) AND auth.uid() IS NOT NULL;
$$;

-- Partner joins the owner's space with a valid code.
CREATE OR REPLACE FUNCTION public.accept_household_invite(_code text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE inv public.household_invites%ROWTYPE;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'not_signed_in'; END IF;
  SELECT * INTO inv FROM public.household_invites WHERE code = upper(trim(_code)) FOR UPDATE;
  IF NOT FOUND OR inv.used_by IS NOT NULL OR inv.expires_at <= now() THEN RAISE EXCEPTION 'invalid_invite'; END IF;
  IF inv.owner_id = auth.uid() THEN RAISE EXCEPTION 'own_invite'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = auth.uid()) THEN RAISE EXCEPTION 'already_member'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE owner_id = auth.uid()) THEN RAISE EXCEPTION 'has_partners'; END IF;
  IF EXISTS (SELECT 1 FROM public.household_members WHERE member_id = inv.owner_id) THEN RAISE EXCEPTION 'invalid_invite'; END IF;
  INSERT INTO public.household_members (member_id, owner_id) VALUES (auth.uid(), inv.owner_id);
  UPDATE public.household_invites SET used_by = auth.uid(), used_at = now() WHERE code = inv.code;
  RETURN inv.owner_id;
END; $$;

REVOKE ALL ON FUNCTION public.create_household_invite() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_household_invite(text) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.accept_household_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_household_invite() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_household_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_household_invite(text) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.household_members;