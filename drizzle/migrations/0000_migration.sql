
-- Shared updated_at trigger
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- Profiles (one per account)
CREATE TABLE public.profiles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL DEFAULT '',
  display_name text NOT NULL DEFAULT '',
  profile_name text NOT NULL DEFAULT 'Fatou',
  father_name text NOT NULL DEFAULT 'Bala',
  profile_age integer NOT NULL DEFAULT 30,
  title_color_hex text NOT NULL DEFAULT '',
  profile_photo_path text,
  ivf_transfer_date date,
  embryo_age_days integer NOT NULL DEFAULT 5,
  due_date date,
  current_week_number integer NOT NULL DEFAULT 1,
  is_twin_mode boolean NOT NULL DEFAULT false,
  selected_size_theme text NOT NULL DEFAULT 'FRUITS',
  selected_design_color text NOT NULL DEFAULT 'WARM_CREAM',
  current_language text NOT NULL DEFAULT 'fr',
  achieved_milestone_ids text[] NOT NULL DEFAULT '{}',
  cycle_length_days integer NOT NULL DEFAULT 28,
  period_days_ago integer NOT NULL DEFAULT 0,
  seeded_defaults boolean NOT NULL DEFAULT false,
  legacy_firebase_uid text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own profile select" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "own profile insert" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "own profile update" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE TRIGGER profiles_updated BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Prevent users from setting the server-controlled legacy mapping
CREATE OR REPLACE FUNCTION public.protect_legacy_uid()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF current_setting('request.jwt.claim.role', true) = 'authenticated' OR auth.role() = 'authenticated' THEN
    IF TG_OP = 'INSERT' THEN NEW.legacy_firebase_uid := NULL;
    ELSE NEW.legacy_firebase_uid := OLD.legacy_firebase_uid; END IF;
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER profiles_protect_legacy BEFORE INSERT OR UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.protect_legacy_uid();

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, COALESCE(NEW.email, ''), COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'name', ''))
  ON CONFLICT (user_id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Helper to create owner-scoped tables
CREATE TABLE public.pregnancy_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL DEFAULT current_date,
  logged_at timestamptz NOT NULL DEFAULT now(),
  weight_kg numeric NOT NULL DEFAULT 0,
  water_glasses integer NOT NULL DEFAULT 0,
  mood text NOT NULL DEFAULT 'Calm',
  symptoms text NOT NULL DEFAULT '',
  blood_pressure text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  synced_health_connect boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.kick_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  logged_at timestamptz NOT NULL DEFAULT now(),
  duration_seconds integer NOT NULL DEFAULT 0,
  kick_count integer NOT NULL DEFAULT 10,
  target_reached boolean NOT NULL DEFAULT true,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.baby_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  logged_at timestamptz NOT NULL DEFAULT now(),
  log_type text NOT NULL,
  detail text NOT NULL DEFAULT '',
  duration_seconds integer NOT NULL DEFAULT 0,
  amount_ml integer NOT NULL DEFAULT 0,
  notes text NOT NULL DEFAULT '',
  synced_health_connect boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.journal_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  week_number integer NOT NULL DEFAULT 1,
  entry_date date NOT NULL DEFAULT current_date,
  logged_at timestamptz NOT NULL DEFAULT now(),
  title text NOT NULL DEFAULT '',
  reflection text NOT NULL DEFAULT '',
  photo_path text,
  category text NOT NULL DEFAULT 'Belly Bump',
  audio_path text,
  video_path text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  week_suggested integer NOT NULL DEFAULT 0,
  scheduled_at timestamptz NOT NULL DEFAULT now(),
  doctor_name text NOT NULL DEFAULT '',
  location text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  is_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.checklist_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  category text NOT NULL,
  title text NOT NULL,
  is_checked boolean NOT NULL DEFAULT false,
  is_custom boolean NOT NULL DEFAULT false,
  order_index integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.medical_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  type text NOT NULL DEFAULT 'DOCTOR',
  name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  amount numeric NOT NULL DEFAULT 0,
  category text NOT NULL DEFAULT 'Autre',
  entry_date date NOT NULL DEFAULT current_date,
  logged_at timestamptz NOT NULL DEFAULT now(),
  receipt_path text,
  notes text NOT NULL DEFAULT '',
  vendor_name text NOT NULL DEFAULT '',
  medication_names text NOT NULL DEFAULT '',
  itemized_details text NOT NULL DEFAULT '',
  copay_amount numeric NOT NULL DEFAULT 0,
  tax_amount numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.wallet_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  document_type text NOT NULL DEFAULT 'INSURANCE',
  holder_name text NOT NULL DEFAULT '',
  document_number text NOT NULL DEFAULT '',
  expiration_date text NOT NULL DEFAULT '',
  photo_path text,
  photo_back_path text,
  google_drive_link text,
  notes text NOT NULL DEFAULT '',
  member_id text NOT NULL DEFAULT '',
  group_number text NOT NULL DEFAULT '',
  rx_bin text NOT NULL DEFAULT '',
  plan_type text NOT NULL DEFAULT '',
  copay_info text NOT NULL DEFAULT '',
  card_color_hex text NOT NULL DEFAULT '',
  card_gradient_end_hex text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.glycemia_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  entry_date date NOT NULL DEFAULT current_date,
  period text NOT NULL,
  glucose_mg_dl numeric NOT NULL,
  target_max_mg_dl numeric NOT NULL DEFAULT 95,
  notes text NOT NULL DEFAULT '',
  logged_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.contractions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  started_at timestamptz NOT NULL,
  ended_at timestamptz NOT NULL,
  duration_seconds integer NOT NULL DEFAULT 0,
  interval_seconds integer NOT NULL DEFAULT 0,
  intensity text NOT NULL DEFAULT 'MODEREE',
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.baby_names (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  name text NOT NULL,
  gender text NOT NULL DEFAULT 'SURPRISE',
  origin_or_meaning text NOT NULL DEFAULT '',
  mom_rating integer NOT NULL DEFAULT 5,
  dad_rating integer NOT NULL DEFAULT 5,
  is_favorite boolean NOT NULL DEFAULT false,
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.couple_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  author text NOT NULL,
  recipient text NOT NULL,
  title text NOT NULL DEFAULT '',
  message text NOT NULL DEFAULT '',
  logged_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.ivf_state (
  user_id uuid PRIMARY KEY DEFAULT auth.uid(),
  active_phase_number integer NOT NULL DEFAULT 1,
  cycle_day integer NOT NULL DEFAULT 1,
  completed_task_ids text[] NOT NULL DEFAULT '{}',
  dose_taken_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY['pregnancy_logs','kick_sessions','baby_logs','journal_entries','appointments','checklist_items','medical_contacts','expenses','wallet_documents','glycemia_records','contractions','baby_names','couple_notes','ivf_state']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "own rows select" ON public.%I FOR SELECT TO authenticated USING (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "own rows insert" ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "own rows update" ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)', t);
    EXECUTE format('CREATE POLICY "own rows delete" ON public.%I FOR DELETE TO authenticated USING (auth.uid() = user_id)', t);
    EXECUTE format('CREATE TRIGGER %I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()', t || '_updated', t);
    IF t <> 'ivf_state' THEN
      EXECUTE format('CREATE INDEX %I ON public.%I (user_id)', t || '_user_idx', t);
    END IF;
  END LOOP;
END $$;

-- Private storage for photos, receipts, cards, voice notes: files live under <user_id>/...
CREATE POLICY "own files select" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own files insert" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own files update" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "own files delete" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'media' AND (storage.foldername(name))[1] = auth.uid()::text);
