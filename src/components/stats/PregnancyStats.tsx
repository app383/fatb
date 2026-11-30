import { useLang, localize, tr, appLocale } from "@/lib/i18n";
import type { ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { PageHeader } from '@/components/app/PageHeader';
import { usePregnancy } from '@/hooks/use-profile';
import { useRows } from '@/lib/db';
import { formatDate, toIsoDate } from '@/lib/pregnancy';

function ChartCard({ title, empty, children }: { title: string; empty: boolean; children: ReactNode }) {
  useLang();
  return <section className="card-soft min-w-0 p-4"><h2 className="mb-4 text-lg">{localize(title)}</h2>
    {empty ? <p className="py-8 text-center text-sm text-muted-foreground">{tr("Aucune donnée enregistrée pour le moment.")}</p>
      : <div className="h-56 w-full" role="img" aria-label={localize(title)}>{localize(children)}</div>}
  </section>;
}
export function PregnancyStats() {
  useLang();
  const { week } = usePregnancy();
  const logs = useRows('pregnancy_logs', { orderBy: 'entry_date', ascending: true });
  const sessions = useRows('kick_sessions', { orderBy: 'logged_at', ascending: true });
  if (logs.isPending || sessions.isPending) return <div role="status" className="space-y-4">
    <PageHeader title={tr("Statistiques")} subtitle={tr("Chargement de vos tendances…")} />
    <div className="h-40 animate-pulse rounded-3xl bg-muted" /><div className="h-56 animate-pulse rounded-3xl bg-muted" />
  </div>;
  if (logs.isError || sessions.isError) return <div className="card-soft space-y-3 p-5" role="alert">
    <h1>{tr("Statistiques indisponibles")}</h1><p className="text-sm text-muted-foreground">{tr("Vos données n’ont pas pu être chargées.")}</p>
    <button className="min-h-11 rounded-xl bg-primary px-4 text-primary-foreground" onClick={() => { void logs.refetch(); void sessions.refetch(); }}>{tr("Réessayer")}</button>
  </div>;
  const entries = logs.data ?? [];
  const kicks = sessions.data ?? [];
  const todayLog = entries.filter(row => row.entry_date === toIsoDate(new Date())).at(-1);
  const weights = entries.filter(row => row.weight_kg > 0).map(row => ({ date: row.entry_date, value: row.weight_kg }));
  const water = entries.map(row => ({ date: row.entry_date, value: row.water_glasses }));
  const moodCounts = new Map<string, number>();
  for (const row of entries) { const mood = row.mood.trim(); if (mood) moodCounts.set(mood, (moodCounts.get(mood) ?? 0) + 1); }
  const moods = [...moodCounts].map(([label, value]) => ({ label, value }));
  const kickData = kicks.map(row => ({ date: row.logged_at, value: row.kick_count }));
  const totalKicks = kicks.reduce((sum, row) => sum + row.kick_count, 0);
  const reached = kicks.filter(row => row.target_reached).length;
  const change = weights.length > 1 ? weights[weights.length - 1]!.value - weights[0]!.value : null;
  const number = new Intl.NumberFormat(appLocale(), { maximumFractionDigits: 1 });
  const dateTick = (value: string) => formatDate(value);
  const metrics = [
    ['Poids', weights.length ? `${number.format(weights.at(-1)!.value)} kg` : 'Non renseigné'],
    ['Hydratation', todayLog ? `${todayLog.water_glasses} / 8 verres` : 'Non renseignée'],
    ['Coups fœtaux', `${totalKicks} coups`],
    ['Tension art.', todayLog?.blood_pressure || 'Non renseignée'],
  ];
  return <div className="space-y-5 pb-6">
    <PageHeader title={tr("Statistiques")} subtitle={tr("VOTRE GROSSESSE EN CHIFFRES")} />
    <section className="hero-gradient rounded-3xl p-6"><p className="text-sm">{tr("Semaine")}{" "}{localize(week)}</p><h2 className="mt-2 text-2xl">{localize(entries.length + kicks.length)} {tr("entrées enregistrées")}</h2><p className="mt-2 text-sm">{tr("Chaque petit suivi raconte votre parcours.")}</p></section>
    <section className="card-soft space-y-4 p-5"><h2 className="text-xl">{tr("Santé & Métriques corporelles")}</h2>
      <dl className="grid grid-cols-2 gap-3">{metrics.map(([label, value]) => <div key={label} className="rounded-2xl bg-muted p-3"><dt className="text-xs text-muted-foreground">{localize(label)}</dt><dd className="mt-1 font-semibold">{localize(value)}</dd></div>)}</dl>
      <p className="text-sm text-muted-foreground">{tr("Health Connect est disponible uniquement sur Android — saisie manuelle ici.")}</p>
      <Link to="/log" className="inline-flex min-h-11 items-center font-medium text-primary">{tr("Compléter mon suivi du jour →")}</Link>
    </section>
    {localize(change !== null && <p className="text-sm text-muted-foreground">{tr("Évolution du poids depuis la première mesure :")}{" "}{localize(change > 0 ? '+' : '')}{localize(number.format(change))} {tr("kg.")}</p>)}
    <ChartCard title={tr("Poids maternel · kg")} empty={!weights.length}><ResponsiveContainer width="100%" height="100%">
      <LineChart data={weights} margin={{ right: 12, left: -15 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={dateTick} minTickGap={45} /><YAxis domain={['auto', 'auto']} /><Tooltip labelFormatter={value => formatDate(String(value))} /><Line name={tr("Poids (kg)")} dataKey="value" stroke="var(--chart-1)" strokeWidth={3} type="monotone" /></LineChart>
    </ResponsiveContainer></ChartCard>
    <ChartCard title={tr("Hydratation quotidienne · verres")} empty={!water.length}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={water} margin={{ right: 12, left: -15 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={dateTick} minTickGap={45} /><YAxis allowDecimals={false} /><Tooltip labelFormatter={value => formatDate(String(value))} /><Bar name={tr("Verres")} dataKey="value" fill="var(--chart-2)" radius={[6, 6, 0, 0]} /></BarChart>
    </ResponsiveContainer></ChartCard>
    <ChartCard title={tr("Humeurs enregistrées")} empty={!moods.length}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={moods} margin={{ right: 12, left: -15 }}><XAxis dataKey="label" /><YAxis allowDecimals={false} /><Tooltip /><Bar name={tr("Entrées")} dataKey="value" fill="var(--chart-3)" radius={[6, 6, 0, 0]} /></BarChart>
    </ResponsiveContainer></ChartCard>
    <ChartCard title={tr("Mouvements fœtaux · par séance")} empty={!kickData.length}><ResponsiveContainer width="100%" height="100%">
      <BarChart data={kickData} margin={{ right: 12, left: -15 }}><CartesianGrid stroke="var(--border)" vertical={false} /><XAxis dataKey="date" tickFormatter={dateTick} minTickGap={45} /><YAxis allowDecimals={false} /><Tooltip labelFormatter={value => formatDate(String(value))} /><Bar name={tr("Coups")} dataKey="value" fill="var(--chart-4)" radius={[6, 6, 0, 0]} /></BarChart>
    </ResponsiveContainer></ChartCard>
    <section className="card-soft p-5"><h2 className="mb-4 text-xl">{tr("Activités les plus suivies")}</h2><ul className="space-y-3 text-sm">
      <li>{tr("Mouvements fœtaux :")}{" "}{localize(kicks.length)} {tr("séances")}</li><li>{tr("Poids maternel :")}{" "}{localize(weights.length)} {tr("entrées")}</li>
      <li>{tr("Hydratation quotidienne :")}{" "}{localize(todayLog?.water_glasses ?? 0)} {tr("verres aujourd’hui")}</li>
      <li>{tr("Suivi des symptômes :")}{" "}{localize(entries.filter(row => row.symptoms.trim()).length)} {tr("entrées")}</li>
      <li>{tr("Objectif de 10 coups atteint :")}{" "}{localize(reached)} / {localize(kicks.length)} {tr("séances")}</li>
    </ul></section>
  </div>;
}
