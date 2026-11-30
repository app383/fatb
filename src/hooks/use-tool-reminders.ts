import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useRows } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { useSpace } from "@/hooks/use-space";
import { useLang } from "@/lib/i18n";
import { DEFAULT_REMINDERS, readReminderPreferences, writeReminderPreferences, toolReminders, type ReminderPreferences } from "@/lib/pregnancy-tools";

export function useToolPreferences() {
  const { data: space } = useSpace();
  const [preferences, setPreferences] = useState({ ...DEFAULT_REMINDERS });
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!space?.userId) return;
    const refresh = () => { setPreferences(readReminderPreferences(space.userId)); setReady(true); };
    refresh();
    window.addEventListener("mb-tools-preferences-changed", refresh);
    window.addEventListener("storage", refresh);
    return () => { window.removeEventListener("mb-tools-preferences-changed", refresh); window.removeEventListener("storage", refresh); };
  }, [space?.userId]);
  function save(patch: Partial<ReminderPreferences>) {
    if (!space?.userId) return;
    const next = { ...readReminderPreferences(space.userId), ...patch };
    writeReminderPreferences(space.userId, next); setPreferences(next);
  }
  return { preferences, save, ready, space };
}
export function useToolReminders() {
  const lang = useLang();
  const pregnancy = usePregnancy();
  const appointments = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const ivf = useQuery({ queryKey: ["tools-ivf"], queryFn: async () => {
    const { data, error } = await supabase.from("ivf_state").select("*").maybeSingle();
    if (error) throw error;
    return data;
  } });
  const prefs = useToolPreferences();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(timer); }, []);
  return { ...prefs, appointments, ivf, pregnancy, now, reminders: toolReminders({ appointments: appointments.data ?? [], transfer: pregnancy.transfer, embryoAge: pregnancy.embryoAge, due: pregnancy.due, refill: ivf.data ?? null, preferences: prefs.preferences, lang, now }) };
}