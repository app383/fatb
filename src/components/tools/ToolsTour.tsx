import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useLang } from "@/lib/i18n";

export function ToolsTour({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lang = useLang();
  const [step, setStep] = useState(0);
  const t = (fr: string, en: string) => lang === "fr" ? fr : en;
  const steps = [
    { title: t("Votre espace privé", "Your private space"), body: t("Fatou et Bala partagent le même suivi avec leurs comptes liés. Les données déjà consultées restent accessibles hors ligne sur cet appareil.", "Fatou and Bala share tracking through their linked accounts. Previously loaded records remain available offline on this device."), to: "/couple", label: t("Espace couple", "Couple space") },
    { title: t("Portefeuille & sécurité", "Wallet & privacy"), body: t("Les cartes d'identité sont protégées par un code distinct sur cet appareil. Le scan reste local. Le code se modifie dans Réglages.", "Identity cards use a separate device PIN. Scanning stays on your device. Change the PIN in Settings."), to: "/settings", label: t("Réglages", "Settings") },
    { title: t("Préparer la rencontre", "Getting ready for baby"), body: t("Retrouvez votre valise, les rendez-vous et les traitements dans leurs rubriques habituelles. Le compte à rebours suit votre date de terme enregistrée.", "Your bag, appointments and treatments remain in their usual sections. The countdown uses your saved due date."), to: "/bag", label: t("Valise maternité", "Hospital bag") },
    { title: t("Vos nouveaux outils", "Your new tools"), body: t("Poids et tension, rappels et synthèse PDF sont réunis ici. Les boutons FR/EN et la palette restent au même endroit en haut de l'application.", "Weight and blood pressure, reminders and the summary PDF are collected here. FR/EN and palette controls stay in the app header."), to: "/health-tracking", label: t("Poids & tension", "Weight & blood pressure") },
  ] as const;
  const current = steps[step];
  if (!current) return null;
  return <Dialog open={open} onOpenChange={value => { if (!value) { onClose(); setStep(0); } }}>
    <DialogContent className="max-w-md"><DialogHeader><DialogTitle>{current.title}</DialogTitle><DialogDescription>{current.body}</DialogDescription></DialogHeader>
      <p className="text-xs text-muted-foreground">{step + 1} / {steps.length}</p>
      <Button asChild variant="soft" onClick={() => { onClose(); setStep(0); }}><Link to={current.to}>{current.label}</Link></Button>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => { onClose(); setStep(0); }}>{t("Passer", "Skip")}</Button>
        <div className="flex gap-2"><Button size="icon" variant="outline" disabled={step === 0} aria-label={t("Précédent", "Previous")} onClick={() => setStep(value => value - 1)}><ChevronLeft className="size-4" /></Button>
          <Button onClick={() => { if (step === steps.length - 1) { onClose(); setStep(0); } else setStep(value => value + 1); }}>{step === steps.length - 1 ? <><Check className="size-4" />{t("Terminer", "Finish")}</> : <>{t("Suivant", "Next")}<ChevronRight className="size-4" /></>}</Button></div>
      </div>
    </DialogContent>
  </Dialog>;
}