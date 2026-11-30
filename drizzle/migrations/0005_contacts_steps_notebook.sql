ALTER TABLE public.medical_contacts
  ADD COLUMN IF NOT EXISTS clinic text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS secondary_phone text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS website text NOT NULL DEFAULT '',
  ADD COLUMN IF NOT EXISTS pinned boolean NOT NULL DEFAULT false;
ALTER TABLE public.appointments ADD COLUMN IF NOT EXISTS category text NOT NULL DEFAULT 'rdv';

CREATE TABLE public.notebook_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT '',
  content text NOT NULL DEFAULT '',
  category text NOT NULL DEFAULT 'questions',
  pregnancy_week integer,
  pinned boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.voice_memos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL DEFAULT '',
  audio_path text NOT NULL,
  mime_type text NOT NULL DEFAULT 'audio/webm',
  duration_seconds integer NOT NULL DEFAULT 0,
  note text NOT NULL DEFAULT '',
  pregnancy_week integer,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notebook_notes, public.voice_memos TO authenticated;
GRANT ALL ON public.notebook_notes, public.voice_memos TO service_role;

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['notebook_notes','voice_memos']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "space rows select" ON public.%I FOR SELECT TO authenticated USING (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows update" ON public.%I FOR UPDATE TO authenticated USING (user_id = public.current_space_owner()) WITH CHECK (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "space rows delete" ON public.%I FOR DELETE TO authenticated USING (user_id = public.current_space_owner())', t);
    EXECUTE format('CREATE POLICY "allowlisted emails only" ON public.%I AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.current_user_allowed())) WITH CHECK ((SELECT public.current_user_allowed()))', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE INSERT ON public.%I FOR EACH ROW EXECUTE FUNCTION public.assign_space_owner()', t || '_space_owner', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated_at', t);
    EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
  END LOOP;
END $$;