CREATE TABLE public.medication_checkmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  check_date date NOT NULL,
  medication_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT medication_checkmarks_medication_id_nonempty CHECK (length(trim(medication_id)) > 0),
  CONSTRAINT medication_checkmarks_unique_daily_dose UNIQUE (user_id, check_date, medication_id)
);
GRANT SELECT, INSERT, DELETE ON public.medication_checkmarks TO authenticated;
GRANT ALL ON public.medication_checkmarks TO service_role;
ALTER TABLE public.medication_checkmarks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "space rows select" ON public.medication_checkmarks FOR SELECT TO authenticated USING (user_id = (select public.current_space_owner()));
CREATE POLICY "space rows insert" ON public.medication_checkmarks FOR INSERT TO authenticated WITH CHECK (user_id = (select public.current_space_owner()));
CREATE POLICY "space rows delete" ON public.medication_checkmarks FOR DELETE TO authenticated USING (user_id = (select public.current_space_owner()));
CREATE POLICY "allowlisted emails only" ON public.medication_checkmarks AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT public.current_user_allowed())) WITH CHECK ((SELECT public.current_user_allowed()));
CREATE TRIGGER medication_checkmarks_space_owner BEFORE INSERT ON public.medication_checkmarks FOR EACH ROW EXECUTE FUNCTION public.assign_space_owner();
ALTER PUBLICATION supabase_realtime ADD TABLE public.medication_checkmarks;