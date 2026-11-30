import { useLang, tr, localize, appLocale, getLang, speechLang } from "@/lib/i18n";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Volume2, Square, ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  usePregnancy,
  useUpdateProfile,
  transferUpdate,
  dueDateUpdate,
} from "@/hooks/use-profile";
import { SIZE_THEMES, type SizeTheme } from "@/lib/content/weeks";
import { formatDate, toIsoDate } from "@/lib/pregnancy";

export function PregnancyCountdownHeroCard() {
  useLang();
  const p = usePregnancy();
  const update = useUpdateProfile("Dates mises à jour");
  const [edit, setEdit] = useState(false);
  const [transfer, setTransfer] = useState(toIsoDate(p.transfer));
  const [due, setDue] = useState(toIsoDate(p.due));
  const [age, setAge] = useState(p.embryoAge);
  const [mode, setMode] = useState<"transfer" | "due">("transfer");
  return (
    <>
      <section className="hero-gradient rounded-3xl p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-widest opacity-80">
          {tr("Un peu plus près de toi, chaque jour")}</p>
        <div className="mt-4 flex items-center justify-between gap-4">
          <div>
            <p className="text-sm opacity-90">
              {localize(p.gestationalLabel)} {tr("· Semaine")}{" "}{localize(p.week)}
            </p>
            <h2 className="mt-2 text-3xl">{localize(p.daysRemaining)} {tr("jours")}</h2>
            <p className="text-sm opacity-90">{tr("avant notre rencontre")}</p>
          </div>
          <span className="text-6xl animate-float" aria-hidden>
            {localize(p.comparison.emoji)}
          </span>
        </div>
        <p className="mt-4 text-sm">
          {tr("Bébé a la taille d'un(e)")}{" "}{localize(p.comparison.title.toLowerCase())}
        </p>
        <progress
          aria-label={tr("Progression de grossesse")}
          className="mt-4 h-2 w-full accent-primary"
          max={280}
          value={Math.max(8, Math.min(280, 280 - p.daysRemaining))}
        />
        <button
          className="mt-2 min-h-11 text-left text-xs underline underline-offset-4"
          onClick={() => {
            setTransfer(toIsoDate(p.transfer));
            setDue(toIsoDate(p.due));
            setAge(p.embryoAge);
            setEdit(true);
          }}
        >
          {tr("Transfert FIV :")}{" "}{localize(formatDate(p.transfer))} {tr("· Modifier le transfert FIV ou la DPA")}</button>
      </section>
      <Dialog open={edit} onOpenChange={setEdit}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("Mon calendrier de grossesse")}</DialogTitle>
            <DialogDescription>
              {tr("Ajustez la date de transfert ou la date prévue d’accouchement.")}</DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              update.mutate(
                mode === "transfer"
                  ? transferUpdate(transfer, age)
                  : dueDateUpdate(due, age),
                { onSuccess: () => setEdit(false) },
              );
            }}
          >
            <div className="flex gap-2">
              <Button
                type="button"
                variant={mode === "transfer" ? "default" : "outline"}
                onClick={() => setMode("transfer")}
              >
                {tr("Transfert FIV")}</Button>
              <Button
                type="button"
                variant={mode === "due" ? "default" : "outline"}
                onClick={() => setMode("due")}
              >
                {tr("DPA")}</Button>
            </div>
            <Label htmlFor="pregnancy-date">
              {localize(mode === "transfer"
                ? "Date du transfert"
                : "Date prévue d’accouchement")}
            </Label>
            <Input
              id="pregnancy-date"
              type="date"
              required
              value={mode === "transfer" ? transfer : due}
              onChange={(e) =>
                mode === "transfer"
                  ? setTransfer(e.target.value)
                  : setDue(e.target.value)
              }
            />
            <Label htmlFor="embryo-age">{tr("Âge de l’embryon")}</Label>
            <select
              id="embryo-age"
              value={age}
              onChange={(e) => setAge(Number(e.target.value))}
              className="min-h-11 w-full rounded-xl border border-border bg-background px-3"
            >
              {[3, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {tr("J")}{localize(n)}
                </option>
              ))}
            </select>
            <Button disabled={update.isPending}>{tr("Enregistrer")}</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
export function Next3MilestonesLiveQueueCard() {
  useLang();
  const { upcoming, gestationalLabel } = usePregnancy();
  return (
    <section className="card-soft p-5">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg">{tr("Prochaines Étapes (Top 3)")}</h2>
        <span className="text-xs text-muted-foreground">
          {localize(gestationalLabel)}
        </span>
      </div>
      {upcoming.length ? (
        upcoming.map((m, i) => (
          <article
            key={m.id}
            className="flex items-center gap-3 border-t border-border py-3"
          >
            <span className="text-2xl">{localize(m.emoji)}</span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm">{localize(m.title)}</h3>
              <p className="text-xs text-muted-foreground">
                {localize(formatDate(m.date))} · {localize(m.subtitle)}
              </p>
            </div>
            <span
              className={
                i === 0
                  ? "rounded-xl bg-primary p-2 text-xs text-primary-foreground"
                  : "rounded-xl bg-muted p-2 text-xs"
              }
            >
              {tr("J−")}{localize(m.daysRemaining)}
            </span>
          </article>
        ))
      ) : (
        <p className="text-sm text-muted-foreground">
          {tr("Toutes les étapes sont franchies. La rencontre approche !")}</p>
      )}
    </section>
  );
}
export function MonthlyPregnancyTracker({
  selectedDate,
  onDateSelected,
}: {
  selectedDate: string;
  onDateSelected: (date: string) => void;
}) {
  useLang();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1, 12);
  });
  const today = toIsoDate(new Date());
  const offset = (month.getDay() + 6) % 7;
  const count = new Date(
    month.getFullYear(),
    month.getMonth() + 1,
    0,
  ).getDate();
  return (
    <section className="card-soft p-5">
      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="icon"
          aria-label={tr("Mois précédent")}
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1, 12))
          }
        >
          <ChevronLeft />
        </Button>
        <h2 className="capitalize">
          {localize(month.toLocaleDateString(appLocale(), {
            month: "long",
            year: "numeric",
          }))}
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label={tr("Mois suivant")}
          onClick={() =>
            setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1, 12))
          }
        >
          <ChevronRight />
        </Button>
      </div>
      <div className="mt-3 grid grid-cols-7 text-center text-sm">
        {(getLang() === "en" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["L", "M", "M", "J", "V", "S", "D"]).map((d, i) => (
          <span key={i} className="py-2 text-muted-foreground">
            {localize(d)}
          </span>
        ))}
        {localize(Array.from({ length: offset }, (_, i) => (
          <span key={`blank-${i}`} />
        )))}
        {localize(Array.from({ length: count }, (_, i) => {
          const iso = toIsoDate(
            new Date(month.getFullYear(), month.getMonth(), i + 1, 12),
          );
          return (
            <button
              key={iso}
              aria-label={localize(formatDate(iso))}
              aria-pressed={iso === selectedDate}
              aria-current={iso === today ? "date" : undefined}
              onClick={() => onDateSelected(iso)}
              className={`min-h-11 rounded-full ${iso === selectedDate ? "bg-primary text-primary-foreground" : iso === today ? "bg-secondary text-foreground font-bold" : "hover:bg-muted"}`}
            >
              {localize(i + 1)}
            </button>
          );
        }))}
      </div>
      <div className="mt-4 flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {localize(formatDate(selectedDate))}
        </p>
        <Button variant="soft" size="sm" asChild>
          <Link to="/agenda">{tr("Ajouter un rendez-vous")}</Link>
        </Button>
      </div>
    </section>
  );
}
export function InteractiveAudioGrowthView() {
  const lang = useLang();
  const p = usePregnancy();
  const update = useUpdateProfile();
  const [speaking, setSpeaking] = useState(false);
  const [supported, setSupported] = useState(false);
  useEffect(() => {
    setSupported("speechSynthesis" in window);
    return () => {
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);
  useEffect(() => { window.speechSynthesis?.cancel(); setSpeaking(false); }, [lang]);
  function toggleAudio() {
    if (!supported) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const speech = new SpeechSynthesisUtterance(
      getLang() === "en" ? `Pregnancy update, week ${p.week}. Your baby is about the size of ${tr(p.comparison.title)}, about ${p.weekData.lengthCm} centimeters long and ${p.weekData.weightGrams} grams. Development: ${tr(p.weekData.babyDevelopment)}. For mom: ${tr(p.weekData.momChanges)}` : `Suivi de grossesse, semaine ${p.week}. Votre bébé a environ la taille d'un(e) ${p.comparison.title}, mesure près de ${p.weekData.lengthCm} centimètres et pèse environ ${p.weekData.weightGrams} grammes. Développement : ${p.weekData.babyDevelopment}. Pour maman : ${p.weekData.momChanges}`,
    );
    speech.lang = speechLang();
    const voice = window.speechSynthesis.getVoices().find(v => v.lang.toLowerCase().startsWith(getLang()));
    if (voice) speech.voice = voice;
    speech.onend = speech.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(speech);
  }
  return (
    <section className="card-soft p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs tracking-widest text-muted-foreground">
            {tr("GUIDE VISUEL 3D & AUDIO")}</p>
          <h2 className="mt-1 text-lg">{tr("Développement Semaine")}{" "}{localize(p.week)}</h2>
        </div>
        <Button
          size="icon"
          aria-label={localize(speaking ? "Arrêter l’audio" : "Lire l’audio")}
          disabled={!supported}
          onClick={toggleAudio}
        >
          {speaking ? (
            <Square className="size-4" />
          ) : (
            <Volume2 className="size-5" />
          )}
        </Button>
      </div>
      <Link
        to="/week"
        className="soft-gradient mt-5 flex min-h-44 flex-col items-center justify-center rounded-3xl"
      >
        <span className="animate-pulse-soft text-7xl">
          {localize(p.comparison.emoji)}
        </span>
        <span className="mt-3 text-sm">
          {localize(p.comparison.title)} · {localize(p.weekData.lengthCm)} {tr("cm ·")}{localize(" ")}
          {localize(p.weekData.weightGrams)} {tr("g")}</span>
      </Link>
      <div className="mt-4 flex flex-wrap gap-2 pb-2">
        {SIZE_THEMES.map((t) => (
          <button
            key={t.id}
            aria-pressed={p.sizeTheme === t.id}
            className={`min-h-11 shrink-0 rounded-full px-4 text-xs ${p.sizeTheme === t.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
            onClick={() => {
              if (supported) window.speechSynthesis.cancel();
              setSpeaking(false);
              update.mutate({ selected_size_theme: t.id as SizeTheme });
            }}
          >
            {localize(t.label)}
          </button>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed">
        {localize(p.weekData.babyDevelopment)}
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        {tr("Pour maman :")}{" "}{localize(p.weekData.momChanges)}
      </p>
      {!supported && (
        <p className="mt-2 text-xs text-muted-foreground">
          {tr("Lecture audio indisponible dans ce navigateur.")}</p>
      )}
    </section>
  );
}
const milestones = [
  [3, "Transfert FIV", "Nidation & hCG", "🧬"],
  [4, "Implantation", "Accroche utérine", "🌱"],
  [8, "1er Battement", "Cœur fœtal détecté", "💓"],
  [12, "Écho T1", "Dépistage 1er trimestre", "🩺"],
  [16, "Mouvements", "Premiers frémissements", "🦋"],
  [20, "Écho T2", "Morphologie détaillée", "🔍"],
  [24, "Viabilité", "Poumons & ouïe actifs", "🎈"],
  [28, "3e Trimestre", "Sommeil & coups vifs", "🌟"],
  [36, "Nidification", "Prise de poids rapide", "🧺"],
  [40, "Jour J", "Prêt pour la naissance", "👶"],
] as const;
export function PregnancyMilestoneTimeline() {
  useLang();
  const { week } = usePregnancy();
  return (
    <section className="card-soft p-5">
      <h2 className="text-lg">{tr("Les grandes étapes de bébé")}</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {milestones.map(([w, title, desc, emoji]) => (
          <article
            key={w}
            className={`rounded-2xl border p-4 ${week >= w ? "border-primary bg-accent" : "border-border bg-surface"}`}
          >
            <span className="text-2xl">{localize(emoji)}</span>
            <p className="mt-2 text-xs text-muted-foreground">
              {tr("Semaine")}{" "}{localize(w)} {localize(week >= w ? "✓" : "")}
            </p>
            <h3 className="mt-1 text-sm">{localize(title)}</h3>
            <p className="mt-1 text-xs text-muted-foreground">{localize(desc)}</p>
          </article>
        ))}
      </div>
    </section>
  );
}
