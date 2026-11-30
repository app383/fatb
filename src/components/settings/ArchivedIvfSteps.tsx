import { useState } from "react";
import { Archive, Delete, LockKeyhole, LockOpen } from "lucide-react";
import { IVFJourney } from "@/components/ivf/IVFJourney";
import { isIvfArchivePin } from "@/lib/content/pregnant-dashboard";
import { tr, useLang } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function ArchivedIvfSteps() {
  useLang();
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  function verify(value: string) {
    if (value.length !== 4) { setPin(value); setError(false); return; }
    if (isIvfArchivePin(value)) {
      setUnlocked(true); setPin(""); setError(false);
    } else {
      setPin(""); setError(true);
    }
  }

  function enter(value: string) {
    verify(value.replace(/\D/g, "").slice(0, 4));
  }

  return (
    <section className="card-soft space-y-4 p-4 sm:p-5" aria-labelledby="ivf-archive-heading">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted text-primary"><Archive className="size-5" /></span>
          <div>
            <h2 id="ivf-archive-heading" className="text-xl">{tr("Étapes FIV archivées", "Archived IVF Steps")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("L'ancien protocole en 4 phases, masqué du suivi principal.", "The previous four-phase protocol, hidden from the main experience.")}</p>
          </div>
        </div>
        {unlocked && <Button variant="outline" size="sm" onClick={() => setUnlocked(false)}><LockKeyhole className="size-4" />{tr("Verrouiller", "Lock")}</Button>}
      </div>

      {unlocked ? (
        <div className="border-t border-border pt-5"><IVFJourney /></div>
      ) : (
        <div className="mx-auto max-w-xs space-y-4 rounded-2xl bg-muted p-4">
          <div className="text-center">
            <LockKeyhole className="mx-auto size-6 text-primary" />
            <p className="mt-2 text-sm font-semibold">{tr("Entrez le PIN à 4 chiffres pour afficher l'archive", "Enter the 4-digit PIN to view the archive")}</p>
          </div>
          <Input aria-label={tr("PIN des archives FIV", "IVF archive PIN")} type="password" inputMode="numeric" autoComplete="off" maxLength={4} value={pin} onChange={event => enter(event.target.value)} className="text-center text-2xl tracking-[0.5em]" />
          {error && <p role="alert" className="text-center text-sm font-semibold text-alert">{tr("PIN incorrect. Réessayez.", "Incorrect PIN. Try again.")}</p>}
          <div className="grid grid-cols-3 gap-2">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map(number => <Button key={number} type="button" variant="outline" className="h-12 bg-background text-xl" onClick={() => enter(pin + number)}>{number}</Button>)}
            <Button type="button" variant="ghost" onClick={() => enter("")}>{tr("Effacer", "Clear")}</Button>
            <Button type="button" variant="outline" className="h-12 bg-background text-xl" onClick={() => enter(pin + "0")}>0</Button>
            <Button type="button" variant="ghost" aria-label={tr("Supprimer le dernier chiffre", "Delete last digit")} onClick={() => enter(pin.slice(0, -1))}><Delete /></Button>
          </div>
          <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground"><LockOpen className="size-3.5" />{tr("L'archive se reverrouille dès que vous quittez Réglages.", "The archive locks again when you leave Settings.")}</p>
        </div>
      )}
    </section>
  );
}
