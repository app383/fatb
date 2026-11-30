import { useLang, localize, tr } from "@/lib/i18n";
import { useEffect, useState, type ReactNode } from "react";
import { Delete, Lock } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { checkPin, clearPin, isPinEnabled, isUnlocked, markUnlocked } from "@/lib/pin";
import logo from "@/assets/fb_logo_circle.webp";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function PinGate({ children }: { children: ReactNode }) {
  useLang();
  const [locked, setLocked] = useState<boolean | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => setLocked(isPinEnabled() && !isUnlocked()), []);

  useEffect(() => {
    if (pin.length !== 4) return;
    checkPin(pin).then((ok) => {
      if (ok) {
        markUnlocked();
        setLocked(false);
      } else {
        setError(true);
        setTimeout(() => setPin(""), 350);
      }
    });
  }, [pin]);

  if (locked === null) return null;
  if (!locked) return <>{localize(children)}</>;

  const press = (k: string) => {
    setError(false);
    if (k === "del") setPin((p) => p.slice(0, -1));
    else if (pin.length < 4) setPin((p) => p + k);
  };

  const resetBySignIn = async () => {
    if (!confirm(localize("Pour réinitialiser le code PIN, reconnectez-vous à votre compte. Continuer ?"))) return;
    clearPin();
    await supabase.auth.signOut();
    window.location.href = "/auth";
  };

  return (
    <div className="grid min-h-dvh place-items-center bg-background px-6">
      <div className="w-full max-w-xs text-center">
        <img src={logo} alt={tr("")} className="mx-auto size-24 rounded-full object-cover shadow-lift" />
        <h1 className="mt-5 flex items-center justify-center gap-2 font-display text-2xl font-semibold">
          <Lock className="size-5 text-primary" /> {tr("Maman &amp; Bébé Protégé")}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{tr("Entrez votre code PIN à 4 chiffres")}</p>
        <div className="my-6 flex justify-center gap-3">
          {[0, 1, 2, 3].map((i) => (
            <span key={i} className={cn("size-4 rounded-full border-2 border-primary transition", i < pin.length && "bg-primary", error && "border-alert bg-alert")} />
          ))}
        </div>
        {localize(error && <p className="-mt-3 mb-3 text-sm font-semibold text-alert">{tr("Code PIN incorrect. Réessayez.")}</p>)}
        <div className="grid grid-cols-3 gap-3">
          {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((k) => (
            <button key={k} onClick={() => press(k)} className="h-16 rounded-2xl bg-card text-2xl font-bold shadow-soft active:scale-95">{localize(k)}</button>
          ))}
          <Button variant="ghost" className="h-16 text-xs" onClick={resetBySignIn}>{tr("Réinit.")}</Button>
          <button onClick={() => press("0")} className="h-16 rounded-2xl bg-card text-2xl font-bold shadow-soft active:scale-95">0</button>
          <button onClick={() => press("del")} aria-label={tr("Effacer")} className="grid h-16 place-items-center rounded-2xl text-muted-foreground active:scale-95"><Delete /></button>
        </div>
      </div>
    </div>
  );
}
