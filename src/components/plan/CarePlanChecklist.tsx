import { useLang, tr } from "@/lib/i18n";
import { useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { CARE_PLAN, carePlanKey, toggleCarePlanTask } from "@/lib/content/care-plan";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";

export function CarePlanChecklist() {
  const lang = useLang() === "en" ? "EN" : "FR";
  const profile = useProfile();
  const update = useUpdateProfile();
  const completed = profile.data?.achieved_milestone_ids ?? [];
  return (
    <section className="space-y-3" aria-labelledby="care-plan-heading">
      <h2 id="care-plan-heading" className="text-lg font-bold">{tr("Feuille de route grossesse", "Pregnancy care roadmap")}</h2>
      <p className="text-xs leading-relaxed text-muted-foreground">{tr(
        "Planning fourni : dates et suivi à confirmer avec votre équipe médicale. Ne modifiez pas vos médicaments sans prescription. Les contacts et garanties 32BJ/Progyny sont à vérifier auprès de votre assureur ; les montants et avantages ne sont pas garantis.",
        "Supplied schedule: confirm dates and care with your medical team. Do not change medication without a prescription. Verify 32BJ/Progyny contacts and coverage with your insurer; amounts and benefits are not guaranteed.",
      )}</p>
      {profile.isError && <div role="alert" className="text-sm text-destructive">{tr("Impossible de charger votre progression.", "Unable to load your progress.")} <Button variant="ghost" onClick={() => void profile.refetch()}>{tr("Réessayer", "Retry")}</Button></div>}
      <Accordion type="multiple" defaultValue={["rma-progyny"]}>
        {CARE_PLAN.map(category => (
          <AccordionItem key={category.id} value={category.id}>
            <AccordionTrigger className="gap-3">
              <span className="min-w-0 font-bold">{category.name[lang]}</span>
              <span className="ml-auto shrink-0 text-xs text-muted-foreground">{category.items.filter(item => completed.includes(carePlanKey(item.id))).length}/{category.items.length}</span>
            </AccordionTrigger>
            <AccordionContent>
              <ul className="divide-y divide-border">
                {category.items.map(item => {
                  const checked = completed.includes(carePlanKey(item.id));
                  return <li key={item.id} className="flex items-start gap-3 py-3">
                    <Checkbox id={`care-${item.id}`} className="mt-1 size-5" checked={checked} disabled={!profile.data || update.isPending} onCheckedChange={() => update.mutate({ achieved_milestone_ids: toggleCarePlanTask(completed, item.id) })} />
                    <div className="min-w-0 flex-1">
                      <label htmlFor={`care-${item.id}`} className={`block cursor-pointer text-sm font-semibold ${checked ? "text-muted-foreground line-through" : "text-foreground"}`}>{item.title[lang]}</label>
                      {item.detail[lang] && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{item.detail[lang]}</p>}
                    </div>
                  </li>;
                })}
              </ul>
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </section>
  );
}