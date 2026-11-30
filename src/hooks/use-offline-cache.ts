// Offline-first: keep the signed-in space's data cached on the device so screens open without internet.
import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { persistQueryClientSubscribe } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { OFFLINE_CACHE_KEY } from "@/lib/offline-session";
import { rowQueryOptions, type TableName, type ListOptions } from "@/lib/db";

const offlineLists: Array<[TableName, ListOptions]> = [
  ["wallet_documents", {}],
  ["expenses", { orderBy: "entry_date" }],
  ["journal_entries", { orderBy: "logged_at" }],
  ["journal_entries", { orderBy: "week_number", ascending: true }],
  ["notebook_notes", { orderBy: "updated_at" }],
  ["voice_memos", {}],
  ["pregnancy_logs", { orderBy: "entry_date" }],
  ["checklist_items", {}],
  ["kick_sessions", { orderBy: "logged_at" }],
  ["contractions", { orderBy: "started_at" }],
  ["appointments", { orderBy: "scheduled_at", ascending: true }],
  ["medical_contacts", { orderBy: "name", ascending: true }],
  ["shopping_items", { orderBy: "created_at" }],
  ["medication_checkmarks", { orderBy: "created_at" }],
];

export { OFFLINE_CACHE_KEY };

export function useOfflineCache(ownerId: string | undefined) {
  const qc = useQueryClient();
  useEffect(() => {
    if (!ownerId || typeof window === "undefined") return;
    const persister = createSyncStoragePersister({
      storage: window.localStorage,
      key: OFFLINE_CACHE_KEY,
      throttleTime: 2000,
    });
    // Restoration already happened in the access gate after checking login + space.
    // Do not run a second, less strictly scoped restore after mounting the shell.
    const unsubscribe = persistQueryClientSubscribe({
      queryClient: qc,
      persister,
      buster: ownerId, // never restore another space's cache
      dehydrateOptions: {
        shouldDehydrateQuery: (q) => q.state.status === "success" && q.queryKey[0] !== "media-url",
      },
    });
    // Prepare the requested tabs' records before they are first opened offline.
    const warm = () => {
      if (!navigator.onLine) return;
      for (const [table, options] of offlineLists)
        void qc.prefetchQuery({ ...rowQueryOptions(table, options), staleTime: 60_000 });
    };
    warm();
    window.addEventListener("online", warm);
    return () => {
      unsubscribe();
      window.removeEventListener("online", warm);
    };
  }, [ownerId, qc]);
}
