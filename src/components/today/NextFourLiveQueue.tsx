// "Prochaines 4 Étapes (File en direct)": live 1-second countdown for the next 4 steps.
import { useEffect, useMemo, useState, useSyncExternalStore, useCallback } from "react";
import { Clock, Plus, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { usePregnancy } from "@/hooks/use-profile";
import { useInsertRow, useRows, useUpdateRow, type Row } from "@/lib/db";
import { upcomingMilestones, formatDateTime } from "@/lib/pregnancy";
import { atNineAm, buildQueue, countdown, DONE_KEY, remainingBadge, STEP_CATEGORIES, stepIcon, type QueueStep, type StepCategory } from "@/utils/upcomingStepsQueue";
import { expiresWithin30Days } from "@/utils/localCardOcr";
import { cn } from "@/lib/utils";
import { tr, useLang, localize } from "@/lib/i18n";

const EVT = "upcoming-steps-done";
const sub = (cb: () => void) => { window.addEventListener(EVT, cb); window.addEventListener("storage", cb); return () => { window.removeEventListener(EVT, cb); window.removeEventListener("storage", cb); }; };
const readDone = () => localStorage.getItem(DONE_KEY) ?? "[]";
function useDoneMilestones() {
  const raw = useSyncExternalStore(sub, readDone, () => "[]");
  const set = useMemo(() => { try { return new Set<string>(JSON.parse(raw) as string[]); } catch { return new Set<string>(); } }, [raw]);
  const add = useCallback((id: string) => { localStorage.setItem(DONE_KEY, JSON.stringify([...set, id])); window.dispatchEvent(new Event(EVT)); }, [set]);
  return [set, add] as const;
}
function useNow() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(id); }, []);
  return now;
}
const pad = (n: number) => String(n).padStart(2, "0");

type Form = { title: string; category: StepCategory; date: string; time: string; location: string };
const toLocalParts = (iso: string) => { const d = new Date(iso); return { date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`, time: `${pad(d.getHours())}:${pad(d.getMinutes())}` }; };

export function NextFourLiveQueue() {
  useLang();
  const p = usePregnancy();
  const now = useNow();
  const cards = useRows("wallet_documents");
  const appts = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const insert = useInsertRow("appointments", tr("Étape ajoutée"));
  const update = useUpdateRow("appointments");
  const [done, markDone] = useDoneMilestones();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row<"appointments"> | null>(null);
  const [form, setForm] = useState<Form>({ title: "", category: "rdv", date: "", time: "09:00", location: "" });

  const all = useMemo<QueueStep[]>(() => {
    const ms = upcomingMilestones(p.due, p.embryoAge, new Date(), 30).map((m) => ({ id: `m:${m.id}`, title: m.title, subtitle: m.subtitle, at: atNineAm(m.date), icon: m.emoji, source: "milestone" as const }));
    const ap = (appts.data ?? []).filter((a) => !a.is_completed).map((a) => ({ id: a.id, title: a.title, subtitle: [a.doctor_name, a.location].filter(Boolean).join(" · "), at: new Date(a.scheduled_at).getTime(), icon: stepIcon(a.category), source: "appointment" as const }));
    const renewals = (cards.data ?? []).filter(c => expiresWithin30Days(c.expiration_date ?? "",new Date(now))).map(c => ({id:`renew:${c.id}:${c.expiration_date}`,title:tr("Renouveler la carte","Renew card")+": "+c.title,subtitle:c.expiration_date ?? "",at:new Date(`${c.expiration_date}T23:59:59`).getTime(),icon:"🪪",source:"milestone" as const}));
    return [...ms, ...ap, ...renewals];
  }, [p.due, p.embryoAge, appts.data, cards.data, now]);
  const queue = buildQueue(all, done, now);

  function openNew() { setEditing(null); setForm({ title: "", category: "rdv", date: "", time: "09:00", location: "" }); setOpen(true); }
  function openStep(s: QueueStep) {
    if (s.source !== "appointment") return;
    const a = appts.data?.find((x) => x.id === s.id); if (!a) return;
    const { date, time } = toLocalParts(a.scheduled_at);
    setEditing(a); setForm({ title: a.title, category: (STEP_CATEGORIES.some((c) => c.id === a.category) ? a.category : "rdv") as StepCategory, date, time, location: a.location }); setOpen(true);
  }
  function complete(s: QueueStep) { if (s.source === "milestone") markDone(s.id); else update.mutate({ id: s.id, values: { is_completed: true } }); }
  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.title.trim() || !form.date) return;
    const scheduled_at = new Date(`${form.date}T${form.time || "09:00"}`).toISOString();
    const values = { title: form.title.trim(), category: form.category, scheduled_at, location: form.location.trim() };
    if (editing) await update.mutateAsync({ id: editing.id, values }); else await insert.mutateAsync({ ...values, week_suggested: p.week, doctor_name: "", notes: "", is_completed: false });
    setOpen(false);
  }

  return (
    <section className="card-soft space-y-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg"><Clock className="size-5 text-primary" />{tr("Prochaines 4 Étapes (File en direct)")}</h2>
        <Button size="sm" variant="soft" onClick={openNew}><Plus className="size-4" />{tr("Ajouter RDV / Étape")}</Button>
      </div>
      {localize(queue.length === 0 ? <p className="text-sm text-muted-foreground">{tr("Aucune étape à venir. Ajoutez un rendez-vous !")}</p> : queue.map((s, i) => {
        const c = countdown(s.at - now);
        const soon = c.days === 0;
        const when = localize(formatDateTime(new Date(s.at).toISOString()));
        const extra = localize(s.subtitle ? ` · ${s.subtitle}` : "");
        if (i === 0) return (
          <article key={s.id} className="rounded-2xl border-2 border-primary bg-background p-3">
            <div className="flex items-start gap-3">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{localize(i + 1)}</span>
              <button className="min-w-0 flex-1 text-left" onClick={() => openStep(s)}>
                <p className="text-sm font-bold">{localize(s.icon)} {localize(s.title)}</p>
                <p className="text-xs text-muted-foreground">{when}{extra}</p>
              </button>
              <span className="shrink-0 rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-primary-foreground">{tr("Prochain")}</span>
            </div>
            <div className={cn("mt-3 grid grid-cols-4 gap-1.5", soon && "animate-pulse-soft")}>
              {([[c.days, "JOURS"], [c.hours, "HEURES"], [c.minutes, "MIN"], [c.seconds, "SEC"]] as const).map(([v, l]) => (
                <div key={l} className="rounded-xl bg-muted py-1.5 text-center"><p className="text-lg font-bold tabular-nums">{localize(pad(v))}</p><p className="text-[10px] text-muted-foreground">{tr(l)}</p></div>
              ))}
            </div>
            <button onClick={() => complete(s)} className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary"><Check className="size-3.5" />{tr("Marquer terminé")}</button>
          </article>
        );
        return (
          <article key={s.id} className="flex items-center gap-2 rounded-xl border border-border bg-background px-2.5 py-1.5">
            <span className="grid size-6 shrink-0 place-items-center rounded-full border border-border text-xs font-bold">{localize(i + 1)}</span>
            <button className="min-w-0 flex-1 text-left" onClick={() => openStep(s)}>
              <p className="truncate text-sm font-semibold">{localize(s.icon)} {localize(s.title)}</p>
              <p className="truncate text-[11px] text-muted-foreground">{when}{extra}</p>
            </button>
            <span className={cn("shrink-0 rounded-full bg-muted px-2 py-0.5 text-[11px] font-semibold tabular-nums", soon && "animate-pulse-soft")}>{localize(remainingBadge(c))}</span>
            <button onClick={() => complete(s)} aria-label={tr("Marquer terminé")} title={tr("Marquer terminé")} className="grid size-7 shrink-0 place-items-center rounded-full border border-border text-primary"><Check className="size-3.5" /></button>
          </article>
        );
      }))}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>{localize(editing ? tr("Modifier l'étape") : tr("Ajouter un RDV / une étape"))}</DialogTitle><DialogDescription>{tr("Elle rejoint la file en direct, triée par date.")}</DialogDescription></DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <div className="space-y-1"><Label htmlFor="st-title">{tr("Titre")}</Label><Input id="st-title" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-2">{STEP_CATEGORIES.map((c) => <button type="button" key={c.id} onClick={() => setForm({ ...form, category: c.id })} className={cn("rounded-xl border p-2 text-xs", form.category === c.id ? "border-primary bg-primary text-primary-foreground" : "border-border")}>{localize(c.icon)} {tr(c.label)}</button>)}</div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1"><Label htmlFor="st-date">{tr("Date")}</Label><Input id="st-date" type="date" required value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
              <div className="space-y-1"><Label htmlFor="st-time">{tr("Heure")}</Label><Input id="st-time" type="time" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="st-loc">{tr("Lieu / Note courte")}</Label><Input id="st-loc" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} /></div>
            <div className="flex gap-2">
              <Button type="submit" className="flex-1" disabled={insert.isPending || update.isPending}>{tr("Enregistrer")}</Button>
              {localize(editing && <Button type="button" variant="outline" onClick={() => { update.mutate({ id: editing.id, values: { is_completed: true } }); setOpen(false); }}><Check className="size-4" />{tr("Marquer terminé")}</Button>)}
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
