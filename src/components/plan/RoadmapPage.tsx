import { useLang, tr, localize } from "@/lib/i18n";
import { useState } from "react";
import { Sparkles, Check } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { BABY_MILESTONES, type BabyMilestone } from "@/lib/content/roadmap";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";

export function RoadmapPage() {
  useLang();
  const profile = useProfile();
  const update = useUpdateProfile();
  const [domain, setDomain] = useState("Tous");
  const [selected, setSelected] = useState<BabyMilestone | null>(null);
  const achieved = profile.data?.achieved_milestone_ids ?? [];
  const count = BABY_MILESTONES.filter(item => achieved.includes(item.id)).length;
  const percentage = BABY_MILESTONES.length ? Math.floor(count / BABY_MILESTONES.length * 100) : 0;
  const filtered = BABY_MILESTONES.filter(item => domain === "Tous" || item.domain === domain);
  const selectedAchieved = selected !== null && achieved.includes(selected.id);
  return <div className="space-y-5 pb-6">
    <PageHeader title={tr("Roadmap 24 Mois Bébé")} subtitle={localize(`${count} / ${BABY_MILESTONES.length} jalons atteints`)} icon={<Sparkles />} />
    <section className="card-soft space-y-3 p-5"><div className="flex justify-between"><h2 className="text-base">{tr("Progression Globale")}</h2><span className="text-primary">{localize(percentage)}%</span></div><Progress value={percentage} aria-label={tr("Progression Globale")} /></section>
    {localize(profile.isPending && <p role="status" className="animate-pulse text-muted-foreground">{tr("Chargement des jalons…")}</p>)}
    {localize(profile.isError && <div role="alert" className="card-soft p-4"><p>{tr("Impossible de charger les jalons enregistrés.")}</p><Button variant="soft" onClick={() => void profile.refetch()}>{tr("Réessayer")}</Button></div>)}
    <div className="flex flex-wrap gap-2 pb-1" aria-label={tr("Domaines")}>{["Tous", "Physique", "Cognitif", "Social"].map(item => <Button className="min-h-11 shrink-0" variant={domain === item ? "default" : "soft"} aria-pressed={domain === item} key={item} onClick={() => setDomain(item)}>{localize(item)}</Button>)}</div>
    <div className="space-y-3">{filtered.map(item => <button className="card-soft block w-full p-5 text-left transition-colors hover:bg-muted focus-visible:outline-primary" key={item.id} onClick={() => setSelected(item)}>
      <div className="mb-2 flex items-center justify-between gap-2"><span className="rounded-full bg-muted px-3 py-1 text-xs text-primary">{localize(item.monthRange)}</span><span className="text-xs text-muted-foreground">{localize(item.domain)}</span>{localize(achieved.includes(item.id) && <Check className="size-5 text-success" aria-label={tr("Jalon atteint")} />)}</div>
      <h2 className="text-lg">{localize(item.title)}</h2><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{localize(item.description)}</p>
    </button>)}</div>
    <Dialog open={selected !== null} onOpenChange={open => { if (!open) setSelected(null); }}><DialogContent>{localize(selected && <><DialogHeader><p className="text-sm text-primary">{localize(selected.monthRange)}</p><DialogTitle>{localize(selected.title)}</DialogTitle><DialogDescription>{tr("Domaine:")}{" "}{localize(selected.domain)}</DialogDescription></DialogHeader><p className="text-sm leading-relaxed">{localize(selected.description)}</p><p className={selectedAchieved ? "text-sm text-success" : "text-sm text-muted-foreground"}>{localize(selectedAchieved ? "Jalon validé avec succès !" : "Astuce: Pratiquez les jeux d'éveil adaptés pour encourager ce développement.")}</p><Button className="min-h-11" disabled={!profile.data || update.isPending} onClick={() => update.mutate({ achieved_milestone_ids: selectedAchieved ? achieved.filter(id => id !== selected.id) : [...achieved, selected.id] })}>{localize(selectedAchieved ? "Marquer non atteint" : "Valider ce jalon")}</Button><Button variant="ghost" onClick={() => setSelected(null)}>{tr("Fermer")}</Button></>)}</DialogContent></Dialog>
  </div>;
}
