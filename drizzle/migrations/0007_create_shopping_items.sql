CREATE TABLE public.shopping_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  url text NOT NULL,
  title text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  tag text NOT NULL DEFAULT 'Autre',
  bought boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.shopping_items TO authenticated;
GRANT ALL ON public.shopping_items TO service_role;
ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "space rows select" ON public.shopping_items FOR SELECT TO authenticated USING (user_id = current_space_owner());
CREATE POLICY "space rows insert" ON public.shopping_items FOR INSERT TO authenticated WITH CHECK (user_id = current_space_owner());
CREATE POLICY "space rows update" ON public.shopping_items FOR UPDATE TO authenticated USING (user_id = current_space_owner()) WITH CHECK (user_id = current_space_owner());
CREATE POLICY "space rows delete" ON public.shopping_items FOR DELETE TO authenticated USING (user_id = current_space_owner());
CREATE POLICY "allowlisted emails only" ON public.shopping_items AS RESTRICTIVE FOR ALL TO authenticated USING ((SELECT current_user_allowed())) WITH CHECK ((SELECT current_user_allowed()));
CREATE TRIGGER shopping_items_space_owner BEFORE INSERT ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION assign_space_owner();
CREATE TRIGGER shopping_items_updated BEFORE UPDATE ON public.shopping_items FOR EACH ROW EXECUTE FUNCTION set_updated_at();
ALTER PUBLICATION supabase_realtime ADD TABLE public.shopping_items;