import { useLang, localize, tr } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { HeartHandshake } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import logo from "@/assets/fb_logo_circle.webp";
import { Button } from "@/components/ui/button";
import { inviteErrorMessage } from "@/components/partner/invite-errors";

export const Route = createFileRoute("/join/$code")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Rejoindre le suivi — Maman & Bébé" },
      {
        name: "description",
        content: "Acceptez l'invitation pour partager le suivi de grossesse en couple.",
      },
      { property: "og:title", content: "Rejoindre le suivi — Maman & Bébé" },
      {
        property: "og:description",
        content: "Acceptez l'invitation pour partager le suivi de grossesse en couple.",
      },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JoinPage,
});

type State =
  | { kind: "loading" }
  | { kind: "signed_out" }
  | { kind: "invalid" }
  | { kind: "ready"; mom: string };

function JoinPage() {
  useLang();
  const { code } = Route.useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) {
        if (!cancelled) setState({ kind: "signed_out" });
        return;
      }
      const { data: rows } = await supabase.rpc("get_household_invite", { _code: code });
      const row = rows?.[0];
      if (cancelled) return;
      setState(
        row?.valid
          ? { kind: "ready", mom: row.owner_name || "votre partenaire" }
          : { kind: "invalid" },
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [code]);

  async function accept() {
    setBusy(true);
    const { error } = await supabase.rpc("accept_household_invite", { _code: code });
    setBusy(false);
    if (error) {
      toast.error(localize(inviteErrorMessage(error.message)));
      return;
    }
    await qc.invalidateQueries();
    toast.success(localize("Bienvenue dans le suivi partagé 💛"));
    void navigate({ to: "/today", replace: true });
  }

  return (
    <div className="min-h-dvh bg-background px-5 py-12">
      <div className="mx-auto max-w-sm animate-rise text-center">
        <img
          src={logo}
          alt={tr("F&B · Compagnon de Grossesse")}
          className="mx-auto size-24 rounded-full object-cover shadow-lift"
        />
        <div className="card-soft mt-6 space-y-4 p-6">
          <HeartHandshake className="mx-auto size-8 text-primary" />
          {state.kind === "loading" && (
            <p role="status" className="text-sm text-muted-foreground">
              {tr("Vérification de l'invitation…")}</p>
          )}
          {localize(state.kind === "signed_out" && (
            <>
              <h1 className="font-display text-2xl font-semibold">{tr("Vous êtes invité·e")}</h1>
              <p className="text-sm text-muted-foreground">
                {tr("Connectez-vous ou créez votre compte pour rejoindre le suivi de grossesse partagé.")}</p>
              <Button asChild className="w-full" size="lg">
                <Link to="/auth" search={{ redirect: `/join/${code}` }}>
                  {tr("Se connecter pour rejoindre")}</Link>
              </Button>
            </>
          ))}
          {localize(state.kind === "invalid" && (
            <>
              <h1 className="font-display text-2xl font-semibold">{tr("Invitation expirée")}</h1>
              <p className="text-sm text-muted-foreground">
                {tr("Ce code n'est plus valable ou a déjà été utilisé. Demandez une nouvelle invitation depuis Réglages.")}</p>
              <Button asChild variant="soft" className="w-full">
                <Link to="/today">{tr("Aller à l'accueil")}</Link>
              </Button>
            </>
          ))}
          {localize(state.kind === "ready" && (
            <>
              <h1 className="font-display text-2xl font-semibold">
                {tr("Rejoindre le suivi de")}{" "}{localize(state.mom)}
              </h1>
              <p className="text-sm text-muted-foreground">
                {tr("Vous verrez et pourrez compléter le même suivi : semaines, journal, rendez-vous, photos et dépenses. Les changements apparaissent en direct sur vos deux téléphones.")}</p>
              <Button className="w-full" size="lg" onClick={() => void accept()} disabled={busy}>
                {tr("Rejoindre")}</Button>
            </>
          ))}
        </div>
      </div>
    </div>
  );
}
