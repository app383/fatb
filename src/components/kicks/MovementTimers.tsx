import { useLang, tr, localize } from "@/lib/i18n";
import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/app/PageHeader';
import { Button } from '@/components/ui/button';
import { usePregnancy } from '@/hooks/use-profile';
import { useDeleteRow, useInsertRow, useRows } from '@/lib/db';
import { formatDateTime, formatDuration } from '@/lib/pregnancy';

function useClock() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 250); return () => window.clearInterval(id); }, []);
  return now;
}
export function MovementTimers({ initialTab = 'kicks' }: { initialTab?: 'kicks' | 'contractions' } = {}) {
  useLang();
  const [tab, setTab] = useState<'kicks' | 'contractions'>(initialTab);
  return <div className="space-y-5 pb-6">
    <PageHeader title={tr("À l’écoute de bébé")} subtitle={tr("Mouvements & contractions")} />
    <div className="grid grid-cols-2 gap-2 rounded-2xl bg-muted p-1">
      <Button variant={tab === 'kicks' ? 'default' : 'ghost'} className="min-h-11" aria-pressed={tab === 'kicks'} onClick={() => setTab('kicks')}>{tr("Coups fœtaux")}</Button>
      <Button variant={tab === 'contractions' ? 'default' : 'ghost'} className="min-h-11" aria-pressed={tab === 'contractions'} onClick={() => setTab('contractions')}>{tr("Contractions 5-1-1")}</Button>
    </div>
    <div hidden={tab !== 'kicks'}><KickTimer /></div>
    <div hidden={tab !== 'contractions'}><ContractionTimer /></div>
    <p className="text-xs text-muted-foreground">{tr("Gardez cette page ouverte pendant le chronométrage. Ces outils ne remplacent pas l’avis de votre équipe médicale.")}</p>
  </div>;
}
function KickTimer() {
  useLang();
  const now = useClock();
  const sessions = useRows('kick_sessions', { orderBy: 'logged_at' });
  const insert = useInsertRow('kick_sessions', 'Séance enregistrée');
  const remove = useDeleteRow('kick_sessions');
  const [count, setCount] = useState(0);
  const [accumulated, setAccumulated] = useState(0);
  const [runningSince, setRunningSince] = useState<number | null>(null);
  const [notes, setNotes] = useState('');
  const [kickTimes, setKickTimes] = useState<number[]>([]);
  const elapsedMs = accumulated + (runningSince === null ? 0 : Math.max(0, now - runningSince));
  const seconds = Math.floor(elapsedMs / 1000);
  const intervals = kickTimes.slice(1).map((time, index) => Math.max(0, Math.floor((time - kickTimes[index]!) / 1000)));
  const latest = intervals.at(-1);
  const average = intervals.length ? Math.round(intervals.reduce((sum, value) => sum + value, 0) / intervals.length) : null;
  function reset() { setCount(0); setAccumulated(0); setRunningSince(null); setNotes(''); setKickTimes([]); }
  function pause() { if (runningSince !== null) { setAccumulated(value => value + Date.now() - runningSince); setRunningSince(null); } }
  function registerKick() {
    const timestamp = Date.now();
    if (runningSince === null) setRunningSince(timestamp);
    const activeTime = accumulated + (runningSince === null ? 0 : timestamp - runningSince);
    setKickTimes(previous => [...previous, activeTime]); setCount(value => value + 1);
  }
  function save() {
    const duration = Math.floor((accumulated + (runningSince === null ? 0 : Date.now() - runningSince)) / 1000);
    pause();
    insert.mutate({ logged_at: new Date().toISOString(), duration_seconds: duration, kick_count: count, target_reached: count >= 10, notes }, { onSuccess: reset });
  }
  return <div className="space-y-5">
    <section className="card-soft space-y-5 p-5 text-center">
      <div><h2 className="text-xl">{tr("Compteur de Coups Fœtaux")}</h2><p className="mt-2 text-sm text-muted-foreground">{tr("Objectif : 10 mouvements en 2 heures (recommandation clinique)")}</p></div>
      <p className="font-display text-5xl tabular-nums" aria-label={tr("Durée de la séance")}>{localize(formatDuration(seconds))}</p>
      <div className="flex justify-center gap-3">
        <Button variant="soft" className="min-h-11" disabled={insert.isPending} onClick={() => runningSince === null ? setRunningSince(Date.now()) : pause()}>{localize(runningSince === null ? 'Démarrer' : 'Pause')}</Button>
        <Button variant="ghost" className="min-h-11" disabled={insert.isPending} onClick={() => { if (count === 0 || window.confirm(localize('Réinitialiser le compteur ?'))) reset(); }}>{tr("Réinitialiser")}</Button>
      </div>
      <button className="hero-gradient mx-auto flex size-48 flex-col items-center justify-center rounded-full shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary disabled:opacity-50"
        aria-label={localize(`Enregistrer un mouvement. ${count} coups comptés`)} disabled={insert.isPending} onClick={registerKick}>
        <span className="text-6xl font-semibold">{localize(count)}</span><span className="mt-3 px-3 text-xs font-semibold">{localize(count >= 10 ? 'Objectif atteint !' : 'APPUI À CHAQUE COUP')}</span>
      </button>
      <div className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-2xl bg-muted p-3"><p className="text-xs text-muted-foreground">{tr("Dernier intervalle")}</p><p className="mt-1 font-semibold">{localize(latest === undefined ? '—' : formatDuration(latest))}</p></div>
        <div className="rounded-2xl bg-muted p-3"><p className="text-xs text-muted-foreground">{tr("Intervalle moyen")}</p><p className="mt-1 font-semibold">{localize(average === null ? '—' : formatDuration(average))}</p></div>
      </div>
      {localize(count >= 10 && <p role="status" className="rounded-2xl bg-success-container p-4 text-sm text-success">{tr("Objectif atteint : 10 mouvements enregistrés en")}{" "}{localize(formatDuration(seconds))}.</p>)}
      {localize(seconds >= 7200 && count < 10 && <p role="alert" className="rounded-2xl bg-alert-container p-4 text-sm text-alert">{tr("Si vous ne sentez pas 10 mouvements en 2 heures, contactez votre sage-femme ou médecin.")}</p>)}
      <label className="block text-left text-sm">{tr("Notes de séance (ex. après le déjeuner, bébé actif)")}<textarea value={notes} onChange={event => setNotes(event.target.value)} disabled={insert.isPending} className="mt-2 min-h-24 w-full rounded-xl border border-border bg-background p-3" />
      </label>
      <Button className="min-h-11 w-full" disabled={!count || insert.isPending} onClick={save}>{localize(insert.isPending ? 'Enregistrement…' : 'Enregistrer la séance de coups')}</Button>
    </section>
    <section className="rounded-2xl bg-accent p-5"><h3 className="mb-2 text-lg">{tr("Quand compter les mouvements ?")}</h3>
      <p className="text-sm leading-relaxed">{tr("À partir de la semaine 28, comptez chaque jour lorsque bébé est actif (souvent le soir ou après un repas). Allongez-vous sur le côté gauche pour optimiser le flux sanguin. Si vous ne sentez pas 10 mouvements en 2 heures, contactez votre sage-femme ou médecin.")}</p>
      <p className="mt-3 text-sm">{tr("En cas de diminution inhabituelle des mouvements, contactez votre maternité sans attendre la fin du chronométrage.")}</p>
    </section>
    <section className="space-y-3"><h2 className="text-xl">{tr("Séances récentes")}</h2>
      {localize(sessions.isPending && <p role="status">{tr("Chargement…")}</p>)}
      {localize(sessions.isError && <Button variant="soft" onClick={() => void sessions.refetch()}>{tr("Réessayer de charger l’historique")}</Button>)}
      {localize(sessions.isSuccess && !sessions.data.length && <p className="card-soft p-5 text-sm text-muted-foreground">{tr("Aucune séance enregistrée pour le moment. Appuyez sur le bouton ci-dessus pour compter les premiers mouvements !")}</p>)}
      {sessions.data?.map(session => <article key={session.id} className="card-soft flex items-start gap-3 p-4">
        <div className="min-w-0 flex-1"><h3 className="font-semibold">{localize(session.target_reached ? 'Objectif atteint (10 coups)' : `${session.kick_count} coups enregistrés`)}</h3>
          <p className="mt-1 text-xs text-muted-foreground">{localize(formatDuration(session.duration_seconds))} · {localize(formatDateTime(session.logged_at))}</p>
          {localize(session.notes && <p className="mt-2 whitespace-pre-wrap text-sm">{localize(session.notes)}</p>)}
        </div>
        <Button size="icon" variant="ghost" className="min-h-11 min-w-11" aria-label={tr("Supprimer cette séance")} disabled={remove.isPending} onClick={() => { if (window.confirm(localize('Supprimer cette séance ?'))) remove.mutate(session.id); }}><Trash2 className="size-4" /></Button>
      </article>)}
    </section>
  </div>;
}
function ContractionTimer() {
  useLang();
  const now = useClock();
  const { momName } = usePregnancy();
  const history = useRows('contractions', { orderBy: 'started_at' });
  const insert = useInsertRow('contractions', 'Contraction enregistrée');
  const remove = useDeleteRow('contractions');
  const [clearing, setClearing] = useState(false);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [endedAt, setEndedAt] = useState<number | null>(null);
  const [intensity, setIntensity] = useState('MODEREE');
  const [notes, setNotes] = useState('');
  const rows = history.data ?? [];
  const duration = startedAt === null ? 0 : Math.max(0, Math.floor(((endedAt ?? now) - startedAt) / 1000));
  const recent = rows.filter(row => { const start = new Date(row.started_at).getTime(); return start >= now - 3600000 && start <= now; });
  const intervals = recent.map(row => row.interval_seconds).filter(value => value > 0);
  const average = intervals.length ? intervals.reduce((sum, value) => sum + value, 0) / intervals.length : 0;
  const alert = recent.length >= 4 && average >= 180 && average <= 360;
  function reset() { setStartedAt(null); setEndedAt(null); setNotes(''); }
  function save() {
    if (startedAt === null) return;
    const end = endedAt ?? Date.now(); setEndedAt(end);
    const previous = rows.find(row => new Date(row.started_at).getTime() < startedAt);
    insert.mutate({ started_at: new Date(startedAt).toISOString(), ended_at: new Date(end).toISOString(),
      duration_seconds: Math.max(0, Math.floor((end - startedAt) / 1000)),
      interval_seconds: previous ? Math.max(0, Math.floor((startedAt - new Date(previous.started_at).getTime()) / 1000)) : 0,
      intensity, notes }, { onSuccess: reset });
  }
  async function clearAll() {
    if (!window.confirm(localize('Effacer l’historique des contractions ? Cette action réinitialisera toutes les contractions enregistrées.'))) return;
    setClearing(true);
    try { for (const row of rows) await remove.mutateAsync(row.id); }
    catch { /* The shared mutation hook reports errors; retain remaining rows. */ }
    finally { setClearing(false); }
  }
  return <div className="space-y-5">
    <section role={alert ? 'alert' : 'note'} className={`rounded-2xl p-5 ${alert ? 'bg-alert-container text-alert' : 'bg-accent'}`}>
      <h2 className="text-xl">{localize(alert ? 'Rythme rapproché détecté — contactez votre maternité' : 'Règle 5-1-1 : Repère Obstétrical')}</h2>
      <p className="mt-3 text-sm leading-relaxed">{tr("Dès que les contractions sont espacées de 5 minutes, durent 1 minute, depuis au moins 1 heure → C'est le moment de partir à la maternité !")}</p>
      {localize(alert && <p className="mt-3 text-sm">{tr("Au moins quatre contractions dans la dernière heure, avec un intervalle moyen de 3 à 6 minutes. Ce repérage ne confirme pas à lui seul la règle 5-1-1 : vérifiez la durée et demandez conseil à votre équipe médicale.")}</p>)}
    </section>
    <section className="card-soft space-y-5 p-5"><h2 className="text-center text-xl">{tr("Chrono contractions")}</h2>
      <p className="text-center font-display text-5xl tabular-nums" aria-label={tr("Durée de la contraction")}>{localize(formatDuration(duration))}</p>
      <label className="block text-sm font-medium">{tr("Intensité")}<select value={intensity} disabled={insert.isPending} onChange={event => setIntensity(event.target.value)} className="mt-2 min-h-11 w-full rounded-xl border border-border bg-background px-3">
          <option value="DOUCE">{tr("Douce")}</option><option value="MODEREE">{tr("Modérée")}</option><option value="INTENSE">{tr("Intense")}</option>
        </select>
      </label>
      <label className="block text-sm">{tr("Notes")}<textarea value={notes} disabled={insert.isPending} onChange={event => setNotes(event.target.value)} className="mt-2 min-h-24 w-full rounded-xl border border-border bg-background p-3" /></label>
      {startedAt === null ? <Button className="min-h-14 w-full" disabled={!history.isSuccess || clearing} onClick={() => { setEndedAt(null); setStartedAt(Date.now()); }}>{tr("Démarrer")}</Button>
        : <div className="space-y-2"><Button className="min-h-14 w-full" disabled={insert.isPending} onClick={save}>{localize(insert.isPending ? 'Enregistrement…' : endedAt !== null ? 'Réessayer l’enregistrement' : 'Arrêter et enregistrer')}</Button>
          <Button variant="ghost" className="min-h-11 w-full" disabled={insert.isPending} onClick={() => { if (window.confirm(localize('Annuler cette contraction ?'))) reset(); }}>{tr("Annuler")}</Button></div>}
      <p className="text-xs text-muted-foreground">{tr("Intervalle mesuré entre le début de deux contractions.")}</p>
    </section>
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2"><h2 className="text-xl">{tr("Historique (")}{localize(rows.length)})</h2>
        {localize(!!rows.length && <Button variant="ghost" className="min-h-11" disabled={clearing || remove.isPending || startedAt !== null} onClick={() => void clearAll()}>{localize(clearing ? 'Suppression…' : 'Tout effacer')}</Button>)}
      </div>
      {localize(history.isPending && <p role="status">{tr("Chargement…")}</p>)}
      {localize(history.isError && <Button variant="soft" onClick={() => void history.refetch()}>{tr("Réessayer de charger l’historique")}</Button>)}
      {localize(history.isSuccess && !rows.length && <p className="card-soft p-5 text-sm text-muted-foreground">{tr("Aucune contraction enregistrée. Appuyez sur Démarrer dès que")}{" "}{localize(momName)} {tr("ressent une contraction.")}</p>)}
      {rows.map(row => <article key={row.id} className="card-soft flex items-start gap-3 p-4"><div className="min-w-0 flex-1">
        <h3 className="font-semibold">{localize(formatDuration(row.duration_seconds))} · {localize(row.intensity === 'DOUCE' ? 'Douce' : row.intensity === 'INTENSE' ? 'Intense' : 'Modérée')}</h3>
        <p className="mt-1 text-xs text-muted-foreground">{localize(formatDateTime(row.started_at))}</p>
        <p className="mt-2 text-sm">{tr("Intervalle :")}{" "}{localize(row.interval_seconds > 0 ? formatDuration(row.interval_seconds) : '—')}</p>
        {localize(row.notes && <p className="mt-2 whitespace-pre-wrap text-sm">{localize(row.notes)}</p>)}
      </div><Button size="icon" variant="ghost" className="min-h-11 min-w-11" aria-label={tr("Supprimer cette contraction")} disabled={remove.isPending || clearing} onClick={() => { if (window.confirm(localize('Supprimer cette contraction ?'))) remove.mutate(row.id); }}><Trash2 className="size-4" /></Button></article>)}
    </section>
  </div>;
}
