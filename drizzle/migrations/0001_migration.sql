
-- Staging for users imported from the original Android app (Firebase). Server-only: no client grants.
CREATE TABLE public.legacy_accounts (
  firebase_uid text PRIMARY KEY,
  email text NOT NULL,
  staging_user_id uuid NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  profile jsonb NOT NULL DEFAULT '{}'::jsonb,
  imported_at timestamptz NOT NULL DEFAULT now(),
  claimed_user_id uuid UNIQUE,
  claimed_at timestamptz
);
CREATE INDEX legacy_accounts_email_idx ON public.legacy_accounts (lower(email));
GRANT ALL ON public.legacy_accounts TO service_role;
ALTER TABLE public.legacy_accounts ENABLE ROW LEVEL SECURITY;
-- No policies: only the service role (server code) can read or write.

-- Moves an imported account's records to a verified signed-in user. Called only from server code
-- after the caller's email is confirmed; requires exactly one unclaimed match for that email.
CREATE OR REPLACE FUNCTION public.claim_legacy_account(_user_id uuid, _email text)
RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  acc public.legacy_accounts%ROWTYPE;
  matches integer;
  t text;
  moved integer := 0;
  n integer;
BEGIN
  IF _user_id IS NULL OR coalesce(_email, '') = '' THEN RETURN 0; END IF;
  IF EXISTS (SELECT 1 FROM public.legacy_accounts WHERE claimed_user_id = _user_id) THEN RETURN 0; END IF;
  SELECT count(*) INTO matches FROM public.legacy_accounts WHERE lower(email) = lower(_email) AND claimed_user_id IS NULL;
  IF matches <> 1 THEN RETURN 0; END IF;
  SELECT * INTO acc FROM public.legacy_accounts WHERE lower(email) = lower(_email) AND claimed_user_id IS NULL FOR UPDATE;

  FOREACH t IN ARRAY ARRAY['pregnancy_logs','kick_sessions','baby_logs','journal_entries','appointments','checklist_items','medical_contacts','expenses','wallet_documents','glycemia_records','contractions','baby_names','couple_notes']
  LOOP
    EXECUTE format('UPDATE public.%I SET user_id = $1 WHERE user_id = $2', t) USING _user_id, acc.staging_user_id;
    GET DIAGNOSTICS n = ROW_COUNT; moved := moved + n;
  END LOOP;

  DELETE FROM public.ivf_state WHERE user_id = _user_id AND EXISTS (SELECT 1 FROM public.ivf_state WHERE user_id = acc.staging_user_id);
  UPDATE public.ivf_state SET user_id = _user_id WHERE user_id = acc.staging_user_id;

  UPDATE public.profiles p SET
    profile_name = coalesce(acc.profile->>'profile_name', p.profile_name),
    father_name = coalesce(acc.profile->>'father_name', p.father_name),
    profile_age = coalesce((acc.profile->>'profile_age')::int, p.profile_age),
    title_color_hex = coalesce(acc.profile->>'title_color_hex', p.title_color_hex),
    ivf_transfer_date = coalesce((acc.profile->>'ivf_transfer_date')::date, p.ivf_transfer_date),
    embryo_age_days = coalesce((acc.profile->>'embryo_age_days')::int, p.embryo_age_days),
    due_date = coalesce((acc.profile->>'due_date')::date, p.due_date),
    current_week_number = coalesce((acc.profile->>'current_week_number')::int, p.current_week_number),
    is_twin_mode = coalesce((acc.profile->>'is_twin_mode')::boolean, p.is_twin_mode),
    selected_size_theme = coalesce(acc.profile->>'selected_size_theme', p.selected_size_theme),
    selected_design_color = coalesce(acc.profile->>'selected_design_color', p.selected_design_color),
    current_language = coalesce(acc.profile->>'current_language', p.current_language),
    achieved_milestone_ids = coalesce(ARRAY(SELECT jsonb_array_elements_text(acc.profile->'achieved_milestone_ids')), p.achieved_milestone_ids),
    cycle_length_days = coalesce((acc.profile->>'cycle_length_days')::int, p.cycle_length_days),
    period_days_ago = coalesce((acc.profile->>'period_days_ago')::int, p.period_days_ago),
    seeded_defaults = true,
    legacy_firebase_uid = acc.firebase_uid
  WHERE p.user_id = _user_id;

  UPDATE public.legacy_accounts SET claimed_user_id = _user_id, claimed_at = now() WHERE firebase_uid = acc.firebase_uid;
  RETURN moved + 1;
END; $$;
REVOKE ALL ON FUNCTION public.claim_legacy_account(uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_legacy_account(uuid, text) TO service_role;
