import { useLang, localize, tr } from "@/lib/i18n";
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronLeft, ChevronRight, Heart, Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/app/PageHeader';
import { Button } from '@/components/ui/button';
import { usePregnancy, useUpdateProfile } from '@/hooks/use-profile';
import { getComparison, getWeek, SIZE_THEMES, type SizeTheme } from '@/lib/content/weeks';

export function WeekBrowser() {
  useLang();
  const pregnancy = usePregnancy();
  const update = useUpdateProfile();
  const [selected, setSelected] = useState<number | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const week = Math.max(1, Math.min(42, selected ?? pregnancy.week));
  const data = getWeek(week);
  const comparison = getComparison(data, pregnancy.sizeTheme);
  const favorite = favorites.includes(week);
  async function share() {
    const text = `Semaine ${week} — ${comparison.title} ${comparison.emoji}\n${data.babyDevelopment}`;
    try {
      if (navigator.share) await navigator.share({ title: `Semaine ${week}`, text });
      else { await navigator.clipboard.writeText(text); toast.success(localize('Copié dans le presse-papiers')); }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) toast.error(localize('Partage impossible'));
    }
  }
  return <div className="space-y-5 pb-6">
    <PageHeader title={localize(`Semaine ${week}`)} subtitle={tr("Une nouvelle étape, ensemble.")} action={<div className="flex">
      <Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={tr("Favori")} aria-pressed={favorite}
        onClick={() => setFavorites(values => favorite ? values.filter(value => value !== week) : [...values, week])}>
        <Heart className={favorite ? 'fill-primary text-primary' : ''} />
      </Button>
      <Button variant="ghost" size="icon" className="min-h-11 min-w-11" aria-label={tr("Partager cette semaine")} onClick={() => void share()}><Share2 /></Button>
    </div>} />
    <section className="card-soft space-y-3 p-4">
      <div className="flex items-center gap-3">
        <Button variant="soft" size="icon" className="min-h-11 min-w-11" aria-label={tr("Semaine précédente")} disabled={week <= 1} onClick={() => setSelected(week - 1)}><ChevronLeft /></Button>
        <label className="min-w-0 flex-1 text-center text-sm font-medium">{tr("Parcourir les semaines (1–42)")}<input type="range" min={1} max={42} value={week} onChange={event => setSelected(Number(event.target.value))}
            className="mt-2 block min-h-11 w-full accent-primary" aria-label={tr("Semaine de grossesse")} aria-valuetext={localize(`Semaine ${week}`)} />
        </label>
        <Button variant="soft" size="icon" className="min-h-11 min-w-11" aria-label={tr("Semaine suivante")} disabled={week >= 42} onClick={() => setSelected(week + 1)}><ChevronRight /></Button>
      </div>
      {localize(selected !== null && <Button variant="ghost" className="min-h-11 w-full" onClick={() => setSelected(null)}>{tr("Revenir à ma semaine actuelle")}</Button>)}
    </section>
    <section className="soft-gradient rounded-3xl p-7 text-center">
      <div className="animate-float text-8xl" aria-hidden="true">{localize(comparison.emoji)}</div>
      <p className="mt-5 text-xs font-semibold tracking-widest text-muted-foreground">{tr("TAILLE DE BÉBÉ")}</p>
      <h2 className="mt-2 text-3xl">{localize(comparison.title)}</h2>
      <p className="mt-3 text-sm text-muted-foreground">{tr("Taille d'un(e)")}{" "}{localize(comparison.title.toLocaleLowerCase('fr'))} · {localize(pregnancy.daysRemaining)} {tr("jours restants avant l'accouchement")}</p>
    </section>
    <div className="flex flex-wrap gap-2 text-xs font-semibold">
      <span className="rounded-full bg-secondary px-3 py-2">{tr("Trimestre")}{" "}{localize(data.trimester)}</span>
      <span className="rounded-full bg-muted px-3 py-2">{tr("Semaine")}{" "}{localize(week)} {tr("sur 40")}</span>
    </div>
    <label className="block text-sm font-medium">{tr("Comparaison de taille")}<select className="mt-2 min-h-11 w-full rounded-xl border border-border bg-card px-3 text-foreground" value={pregnancy.sizeTheme} disabled={update.isPending}
        onChange={event => update.mutate({ selected_size_theme: event.target.value as SizeTheme })}>
        {SIZE_THEMES.map(theme => <option key={theme.id} value={theme.id}>{localize(theme.label)}</option>)}
      </select>
    </label>
    <div className="grid grid-cols-2 gap-3">{[['POIDS', `${data.weightGrams} g`], ['TAILLE', `${data.lengthCm} cm`]].map(([label, value]) =>
      <div key={label} className="card-soft p-4 text-center"><p className="text-xs tracking-wide text-muted-foreground">{localize(label)}</p><p className="mt-1 text-xl font-semibold">{localize(value)}</p></div>)}</div>
    {localize(data.weekNumber !== week && <p className="text-xs text-muted-foreground">{tr("Repères de développement issus de la semaine")}{" "}{localize(data.weekNumber)}{tr(", la plus proche disponible dans le guide.")}</p>)}
    <section className="card-soft space-y-3 p-5"><h2 className="text-xl">{tr("Développement Fœtal")}</h2><p className="text-sm leading-relaxed">{localize(data.babyDevelopment)}</p></section>
    <section className="card-soft space-y-3 p-5"><h2 className="text-xl">{tr("Conseils pour Maman & Symptômes")}</h2><p className="text-sm leading-relaxed">{localize(data.momChanges)}</p>
      <ul className="flex flex-wrap gap-2">{data.commonSymptoms.map(symptom => <li key={symptom} className="rounded-full bg-muted px-3 py-2 text-xs">{localize(symptom)}</li>)}</ul>
    </section>
    <section className="rounded-2xl bg-accent p-5"><h2 className="mb-3 text-xl">{tr("Conseils cliniques")}</h2><p className="text-sm leading-relaxed">{localize(data.clinicalAdvice)}</p></section>
    {localize(pregnancy.isTwin && <section className="rounded-2xl bg-secondary p-5"><h2 className="mb-3 text-xl">{tr("Grossesse gémellaire")}</h2><p className="text-sm leading-relaxed">{localize(data.twinAdvice)}</p></section>)}
    <nav className="grid grid-cols-2 gap-3" aria-label={tr("Suivis associés")}>
      <Link to="/expenses" className="card-soft grid min-h-11 place-items-center p-4 text-sm">{tr("Dépenses")}</Link>
      <Link to="/log" className="card-soft grid min-h-11 place-items-center p-4 text-sm">{tr("Suivi du jour")}</Link>
    </nav>
  </div>;
}
