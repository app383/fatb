import { tr } from "@/lib/i18n";
// Generic owner-scoped data hooks over Lovable Cloud tables (RLS restricts every row to its owner).
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";

type Tables = Database["public"]["Tables"];
export type TableName = Exclude<keyof Tables, "profiles" | "ivf_state" | "legacy_accounts" | "household_members" | "household_invites">;
export type Row<T extends keyof Tables> = Tables[T]["Row"];
export type Insert<T extends keyof Tables> = Tables[T]["Insert"];
export type Update<T extends keyof Tables> = Tables[T]["Update"];

export interface ListOptions {
  orderBy?: string;
  ascending?: boolean;
  limit?: number;
}

export const listKey = (table: TableName) => ["rows", table] as const;

export function rowQueryOptions<T extends TableName>(table: T, opts: ListOptions = {}) {
  const { orderBy = "created_at", ascending = false, limit } = opts;
  return {
    queryKey: [...listKey(table), orderBy, ascending, limit ?? null],
    queryFn: async () => {
      let q = supabase.from(table).select("*").order(orderBy, { ascending });
      if (limit) q = q.limit(limit);
      const { data, error } = await q;
      if (error) throw error;
      return (data ?? []) as unknown as Row<T>[];
    },
  };
}

export function useRows<T extends TableName>(table: T, opts: ListOptions = {}) {
  return useQuery(rowQueryOptions(table, opts));
}

function useInvalidate(table: TableName) {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: listKey(table) });
}

export function useInsertRow<T extends TableName>(table: T, successMessage?: string) {
  const invalidate = useInvalidate(table);
  return useMutation({
    mutationFn: async (values: Insert<T> | Insert<T>[]) => {
      const { data, error } = await supabase.from(table).insert(values as never).select();
      if (error) throw error;
      return data as unknown as Row<T>[];
    },
    onSuccess: () => {
      invalidate();
      if (successMessage) toast.success(tr(successMessage));
    },
    onError: (e: Error) => toast.error(tr("Enregistrement impossible"), { description: tr(e.message) }),
  });
}

export function useUpdateRow<T extends TableName>(table: T, successMessage?: string) {
  const invalidate = useInvalidate(table);
  return useMutation({
    mutationFn: async ({ id, values }: { id: string; values: Update<T> }) => {
      const { error } = await supabase.from(table).update(values as never).eq("id" as never, id as never);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      if (successMessage) toast.success(tr(successMessage));
    },
    onError: (e: Error) => toast.error(tr("Mise à jour impossible"), { description: tr(e.message) }),
  });
}

export function useDeleteRow(table: TableName, successMessage = "Supprimé") {
  const invalidate = useInvalidate(table);
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from(table).delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      invalidate();
      if (successMessage) toast.success(tr(successMessage));
    },
    onError: (e: Error) => toast.error(tr("Suppression impossible"), { description: tr(e.message) }),
  });
}
