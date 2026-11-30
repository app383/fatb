import { useLang, localize, tr } from "@/lib/i18n";
// Invite a partner into the shared space, or leave a space you joined.
import { useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, HeartHandshake, Share2, UserMinus } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useSpace } from "@/hooks/use-space";
import { usePregnancy } from "@/hooks/use-profile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { inviteErrorMessage } from "./invite-errors";

const partnersKey = ["partners"] as const;

function usePartners(ownerId: string | undefined, enabled: boolean) {
  return useQuery({
    queryKey: [...partnersKey, ownerId],
    enabled: enabled && !!ownerId,
    queryFn: async () => {
      const { data: links, error } = await supabase.from("household_members").select("member_id, joined_at").eq("owner_id", ownerId!);
      if (error) throw error;
      if (!links.length) return [];
      const { data: profiles } = await supabase.from("profiles").select("user_id, email, display_name").in("user_id", links.map((l) => l.member_id));
      return links.map((l) => {
        const p = profiles?.find((x) => x.user_id === l.member_id);
        return { id: l.member_id, label: p?.display_name || p?.email || "Partenaire", email: p?.email ?? "", joinedAt: l.joined_at };
      });
    },
  });
}

export function PartnerSharing() {
  useLang();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { data: space } = useSpace();
  const p = usePregnancy();
  const isOwner = !!space && !space.isMember;
  const partners = usePartners(space?.ownerId, isOwner);
  const [code, setCode] = useState<string | null>(null);
  const [joinCode, setJoinCode] = useState("");

  const refreshAll = () => qc.invalidateQueries();

  const createInvite = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc("create_household_invite");
      if (error) throw error;
      return data;
    },
    onSuccess: (c) => setCode(c),
    onError: (e: Error) => toast.error(localize(inviteErrorMessage(e.message))),
  });

  const remove = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase.from("household_members").delete().eq("member_id", memberId);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success(localize(space?.isMember ? "Vous avez quitté le suivi partagé" : "Partenaire retiré"));
      void refreshAll();
    },
    onError: () => toast.error(localize("Action impossible pour le moment")),
  });

  if (!space) return null;
  const link = code ? `${window.location.origin}/join/${code}` : "";

  async function share() {
    const text = `Rejoins notre suivi de grossesse sur Maman & Bébé 💛 Code : ${code}`;
    if (navigator.share) {
      try { await navigator.share({ title: "Maman & Bébé", text, url: link }); return; } catch { /* Cancelled: fall back to copy. */ }
    }
    await navigator.clipboard.writeText(`${text}\n${link}`);
    toast.success(localize("Lien copié"));
  }

  if (space.isMember) {
    return (
      <div className="space-y-3">
        <p className="flex items-start gap-2 text-sm">
          <HeartHandshake className="mt-0.5 size-4 shrink-0 text-primary" />
          {tr("Vous partagez le suivi de grossesse de")}{" "}{localize(p.momName)}{tr(". Tout ce que vous ajoutez est visible par vous deux, en direct.")}</p>
        <Button variant="soft" disabled={remove.isPending} onClick={() => { if (confirm(localize("Quitter le suivi partagé ? Vous ne verrez plus ces données."))) remove.mutate(space.userId); }}>
          <UserMinus className="size-4" /> {tr("Quitter le suivi partagé")}</Button>
      </div>
    );
  }

  const list = partners.data ?? [];
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        {tr("Invitez")}{" "}{localize(p.dadName)} {tr(": il se connecte avec son propre e-mail et voit le même suivi que vous (journal, rendez-vous, photos, dépenses…), mis à jour en direct.")}</p>
      {list.length > 0 && (
        <ul className="space-y-2">
          {list.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted p-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{localize(m.label)}</p>
                {localize(m.email && m.email !== m.label && <p className="truncate text-xs text-muted-foreground">{localize(m.email)}</p>)}
              </div>
              <Button size="sm" variant="ghost" aria-label={localize(`Retirer ${m.label}`)} disabled={remove.isPending} onClick={() => { if (confirm(localize(`Retirer ${m.label} du suivi partagé ?`))) remove.mutate(m.id); }}>
                <UserMinus className="size-4" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {code ? (
        <div className="space-y-3 rounded-2xl border border-border p-4">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">{tr("Code d'invitation · valable 7 jours")}</p>
          <p className="font-display text-3xl font-semibold tracking-[0.2em] text-primary">{localize(code)}</p>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void share()}><Share2 className="size-4" /> {tr("Envoyer l'invitation")}</Button>
            <Button variant="soft" onClick={() => { void navigator.clipboard.writeText(link); toast.success(localize("Lien copié")); }}><Copy className="size-4" /> {tr("Copier le lien")}</Button>
          </div>
        </div>
      ) : (
        <Button onClick={() => createInvite.mutate()} disabled={createInvite.isPending}>
          <HeartHandshake className="size-4" /> {tr("Inviter")}{" "}{localize(p.dadName)}
        </Button>
      )}
      {list.length === 0 && (
        <form
          className="space-y-2 border-t border-border pt-4"
          onSubmit={(e) => {
            e.preventDefault();
            const c = joinCode.trim().toUpperCase();
            if (c) void navigate({ to: "/join/$code", params: { code: c } });
          }}
        >
          <label htmlFor="join-code" className="text-sm font-medium">{tr("Vous avez reçu un code ?")}</label>
          <div className="flex gap-2">
            <Input id="join-code" value={joinCode} onChange={(e) => setJoinCode(e.target.value)} placeholder={tr("ex. 7F3A9C21")} autoCapitalize="characters" />
            <Button type="submit" variant="soft">{tr("Rejoindre")}</Button>
          </div>
        </form>
      )}
    </div>
  );
}


