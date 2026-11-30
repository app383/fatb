import { useLang, localize } from "@/lib/i18n";
// Cross-device sync: one realtime channel per shared space refreshes cached data
// whenever this account, on another device, or a linked partner changes something.
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { listKey, type TableName } from "@/lib/db";
import { profileKey } from "@/hooks/use-profile";

const SYNCED_TABLES = [
  "pregnancy_logs",
  "kick_sessions",
  "baby_logs",
  "journal_entries",
  "appointments",
  "checklist_items",
  "medical_contacts",
  "notebook_notes",
  "voice_memos",
  "expenses",
  "wallet_documents",
  "glycemia_records",
  "contractions",
  "baby_names",
  "couple_notes",
  "shopping_items",
  "medication_checkmarks",
] as const satisfies readonly TableName[];

function keysFor(table: string): QueryKey[] {
  if (table === "profiles") return [profileKey];
  if (table === "ivf_state") return [["ivf-state"], ["tools-ivf"]];
  if ((SYNCED_TABLES as readonly string[]).includes(table)) return [listKey(table as TableName)];
  return [];
}

export type SyncStatus = "connecting" | "live" | "offline";
const SyncContext = createContext<SyncStatus>("connecting");
export const useSyncStatus = () => useContext(SyncContext);

export function LiveSyncProvider({ ownerId, children }: { ownerId: string | null | undefined; children: ReactNode }) {
  useLang();
  const qc = useQueryClient();
  const [status, setStatus] = useState<SyncStatus>("connecting");

  useEffect(() => {
    const update = () => {
      if (!navigator.onLine) setStatus("offline");
    };
    const back = () => {
      setStatus("connecting");
      // Pull anything changed elsewhere while this device was offline.
      void qc.invalidateQueries();
    };
    update();
    window.addEventListener("offline", update);
    window.addEventListener("online", back);
    return () => {
      window.removeEventListener("offline", update);
      window.removeEventListener("online", back);
    };
  }, [qc]);

  useEffect(() => {
    if (!ownerId) return;
    const refresh = (table: string) => {
      // Joining or leaving a shared space changes what every screen should show.
      if (table === "household_members") {
        void qc.invalidateQueries();
        return;
      }
      for (const key of keysFor(table)) void qc.invalidateQueries({ queryKey: key });
    };
    const ownRows = `user_id=eq.${ownerId}`;
    const channel = supabase.channel(`sync-${ownerId}-${Math.random().toString(36).slice(2)}`);
    // One binding per table: owner-filtered inserts/updates (RLS also enforces it).
    for (const table of [...SYNCED_TABLES, "profiles", "ivf_state"]) {
      for (const event of ["INSERT", "UPDATE"] as const) {
        channel.on("postgres_changes", { event, schema: "public", table, filter: ownRows }, () => refresh(table));
      }
      // Deletes carry only the row id, so they cannot be filtered by owner; a refetch is cheap and RLS-scoped.
      channel.on("postgres_changes", { event: "DELETE", schema: "public", table }, () => refresh(table));
    }
    // Partner links (RLS shows only links that involve this account).
    channel.on("postgres_changes", { event: "*", schema: "public", table: "household_members" }, () => refresh("household_members"));
    channel.subscribe((s) => {
      if (s === "SUBSCRIBED") {
        setStatus(navigator.onLine ? "live" : "offline");
        void qc.invalidateQueries();
      } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") {
        setStatus(navigator.onLine ? "connecting" : "offline");
      }
    });
    return () => {
      void supabase.removeChannel(channel);
    };
  }, [ownerId, qc]);

  return <SyncContext.Provider value={status}>{localize(children)}</SyncContext.Provider>;
}
