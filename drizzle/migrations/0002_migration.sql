-- Move the IVF refill reminder from device storage to the account so it follows the user across devices.
ALTER TABLE public.ivf_state
  ADD COLUMN refill_enabled boolean NOT NULL DEFAULT true,
  ADD COLUMN refill_date text NOT NULL DEFAULT '22 nov. 2026',
  ADD COLUMN refill_note text NOT NULL DEFAULT '';

-- Live updates across devices: owner-scoped RLS decides which changes each subscriber receives.
ALTER PUBLICATION supabase_realtime ADD TABLE
  public.profiles,
  public.pregnancy_logs,
  public.kick_sessions,
  public.baby_logs,
  public.journal_entries,
  public.appointments,
  public.checklist_items,
  public.medical_contacts,
  public.expenses,
  public.wallet_documents,
  public.glycemia_records,
  public.contractions,
  public.baby_names,
  public.couple_notes,
  public.ivf_state;