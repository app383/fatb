import { useLang, localize, tr } from "@/lib/i18n";
import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { LockKeyhole } from "lucide-react";
import { BrandHero } from "@/components/brand/BrandHero";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type Search = { redirect?: string | undefined };

export const Route = createFileRoute("/auth")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    redirect: typeof s["redirect"] === "string" ? s["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Verrouillage — Maman & Bébé · F&B" },
      { name: "description", content: "Entrez le code PIN pour accéder à votre espace sécurisé." },
      { property: "og:title", content: "Verrouillage — Maman & Bébé · F&B" },
      { property: "og:description", content: "Entrez le code PIN pour accéder à votre espace sécurisé." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  useLang();
  const { redirect } = Route.useSearch();
  const navigate = useNavigate();
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pin.trim() === "1998") {
      sessionStorage.setItem("mb_auth_pin", "1998");
      toast.success(localize("Accès autorisé"));
      navigate({ to: redirect ? redirect : "/today", replace: true });
    } else {
      setError(true);
      toast.error(localize("Code PIN incorrect. Réessayez."));
    }
  };

  return (
    <div className="bg-brand-backdrop min-h-dvh text-ivory">
      <main className="mx-auto flex min-h-dvh w-full max-w-5xl flex-col items-center justify-center gap-5 px-5 py-6 lg:flex-row lg:gap-12">
        <h1 className="sr-only">{tr("Verrouillage — Maman &amp; Bébé · F&amp;B")}</h1>
        <BrandHero compact className="lg:flex-1" />
        <div className="w-full max-w-sm shrink-0 animate-rise">
          <div className="rounded-3xl border border-rose-gold/35 bg-espresso-raised/90 p-6 shadow-rose-glow backdrop-blur">
            <div className="mb-5 text-center">
              <div className="mx-auto mb-2 flex size-12 items-center justify-center rounded-full bg-rose-gold/15 text-rose-gold ring-1 ring-rose-gold/30">
                <LockKeyhole className="size-6" />
              </div>
              <h2 className="font-serif text-lg font-bold text-rose-gold">{tr("Espace Sécurisé F&amp;B")}</h2>
              <p className="mt-1 text-xs text-rose-gold-soft/80">{tr("Entrez votre code PIN à 4 chiffres (défaut : 1998)")}</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="pin-input" className="text-rose-gold">{tr("Code PIN")}</Label>
                <Input
                  id="pin-input"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  autoFocus
                  placeholder="••••"
                  value={pin}
                  onChange={(e) => {
                    setError(false);
                    setPin(e.target.value.replace(/\D/g, "").slice(0, 4));
                  }}
                  className={`border-rose-gold/40 bg-espresso text-center text-2xl tracking-[0.5em] text-ivory placeholder:tracking-normal placeholder:text-rose-gold-soft/30 focus-visible:ring-rose-gold/50 ${
                    error ? "border-red-400 ring-1 ring-red-400" : ""
                  }`}
                />
              </div>
              <Button
                type="submit"
                size="lg"
                className="bg-rose-gold-metal w-full rounded-full font-semibold tracking-wide text-espresso ring-1 ring-rose-gold-soft/60 hover:brightness-110"
              >
                {tr("Déverrouiller")}
              </Button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
