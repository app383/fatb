import { tr } from "@/lib/i18n";
// Profile + derived pregnancy state (replaces PregnancyViewModel's user fields).
import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  DEFAULT_EMBRYO_AGE,
  DEFAULT_TRANSFER_DATE,
  daysRemaining,
  dueDateFromTransfer,
  gestationalAgeLabel,
  gestationalWeek,
  parseLocalDate,
  toIsoDate,
  transferFromDueDate,
  trimesterForWeek,
  upcomingMilestones,
} from "@/lib/pregnancy";
import { getComparison, getWeek, type SizeTheme } from "@/lib/content/weeks";
import { fetchSpace, currentSpaceOwnerId } from "@/hooks/use-space";

export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type ProfileUpdate = Database["public"]["Tables"]["profiles"]["Update"];

export const profileKey = ["profile"] as const;

export function useProfile() {
  return useQuery({
    queryKey: profileKey,
    queryFn: async () => {
      // The shared space profile (pregnancy dates, names, palette) — the owner's for a partner.
      const space = await fetchSpace();
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", space.ownerId).maybeSingle();
      if (error) throw error;
      if (data) return data;
      if (space.isMember) throw new Error("Profil partagé introuvable");
      const { data: created, error: insErr } = await supabase
        .from("profiles")
        .insert({ user_id: space.userId, email: space.email })
        .select()
        .single();
      if (insErr) throw insErr;
      return created;
    },
  });
}

export function useUpdateProfile(successMessage?: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (values: ProfileUpdate) => {
      const ownerId = await currentSpaceOwnerId();
      const { error } = await supabase.from("profiles").update(values).eq("user_id", ownerId);
      if (error) throw error;
    },
    onMutate: async (values) => {
      await qc.cancelQueries({ queryKey: profileKey });
      const prev = qc.getQueryData<Profile>(profileKey);
      if (prev) qc.setQueryData(profileKey, { ...prev, ...values });
      return { prev };
    },
    onError: (e: Error, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(profileKey, ctx.prev);
      toast.error(tr("Mise à jour impossible"), { description: tr(e.message) });
    },
    onSuccess: () => {
      if (successMessage) toast.success(tr(successMessage));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: profileKey }),
  });
}

/** Everything the screens need about the current pregnancy, derived from the profile. */
export function usePregnancy() {
  const { data: profile } = useProfile();
  return useMemo(() => {
    const embryoAge = profile?.embryo_age_days ?? DEFAULT_EMBRYO_AGE;
    const transfer = parseLocalDate(profile?.ivf_transfer_date ?? DEFAULT_TRANSFER_DATE);
    const due = profile?.due_date ? parseLocalDate(profile.due_date) : dueDateFromTransfer(transfer, embryoAge);
    const week = gestationalWeek(transfer, embryoAge);
    const weekData = getWeek(week);
    const theme = (profile?.selected_size_theme ?? "FRUITS") as SizeTheme;
    return {
      profile,
      momName: profile?.profile_name || "Fatou",
      dadName: profile?.father_name || "Bala",
      embryoAge,
      transfer,
      due,
      week,
      weekData,
      trimester: trimesterForWeek(week),
      sizeTheme: theme,
      comparison: getComparison(weekData, theme),
      gestationalLabel: gestationalAgeLabel(transfer),
      daysRemaining: daysRemaining(due),
      upcoming: upcomingMilestones(due, embryoAge),
      isTwin: profile?.is_twin_mode ?? false,
    };
  }, [profile]);
}

/** Values to persist when the IVF transfer config changes. */
export function transferUpdate(transferIso: string, embryoAge: number): ProfileUpdate {
  const transfer = parseLocalDate(transferIso);
  return {
    ivf_transfer_date: transferIso,
    embryo_age_days: embryoAge,
    due_date: toIsoDate(dueDateFromTransfer(transfer, embryoAge)),
    current_week_number: gestationalWeek(transfer, embryoAge),
  };
}

/** Values to persist when the due date is set manually. */
export function dueDateUpdate(dueIso: string, embryoAge: number): ProfileUpdate {
  const transfer = transferFromDueDate(parseLocalDate(dueIso), embryoAge);
  return {
    due_date: dueIso,
    ivf_transfer_date: toIsoDate(transfer),
    current_week_number: gestationalWeek(transfer, embryoAge),
  };
}
