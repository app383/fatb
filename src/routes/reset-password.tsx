import { useLang, localize, tr } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Nouveau mot de passe — Maman & Bébé" },
      {
        name: "description",
        content: "Choisissez un nouveau mot de passe pour votre compte Maman & Bébé.",
      },
      { property: "og:title", content: "Nouveau mot de passe — Maman & Bébé" },
      {
        property: "og:description",
        content: "Choisissez un nouveau mot de passe pour votre compte Maman & Bébé.",
      },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  useLang();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) {
      toast.error(localize("Impossible de changer le mot de passe"), { description: localize(error.message) });
      return;
    }
    toast.success(localize("Mot de passe mis à jour"));
    navigate({ to: "/today" });
  };
  return (
    <div className="grid min-h-dvh place-items-center bg-background px-5">
      <form onSubmit={submit} className="card-soft w-full max-w-sm space-y-4 p-6">
        <h1 className="font-display text-2xl font-semibold">{tr("Nouveau mot de passe")}</h1>
        <div className="space-y-1.5">
          <Label htmlFor="pw">{tr("Mot de passe")}</Label>
          <Input
            id="pw"
            type="password"
            minLength={6}
            required
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={busy}>
          {tr("Enregistrer")}</Button>
      </form>
    </div>
  );
}
