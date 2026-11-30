import { useLang, tr } from "@/lib/i18n";
import { JOURNAL_CARE_GUIDES } from "@/lib/content/journal-care-guides";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { BookOpen, Pill, Utensils } from "lucide-react";

const icons = { "ivf-profile": BookOpen, "daily-medications": Pill, "nutrition-hydration": Utensils };

export function JournalCareGuides() {
  const lang = useLang() === "en" ? "EN" : "FR";
  return <section className="space-y-3" aria-labelledby="journal-care-heading">
    <h2 id="journal-care-heading" className="text-lg font-bold">{tr("Mes fiches de référence", "My reference guides")}</h2>
    <p className="text-xs leading-relaxed text-muted-foreground">{tr(
      "Repères personnels fournis, à confirmer avec le Dr Brauer et votre équipe de soins. Votre ordonnance prévaut : ne changez ni dose ni date d'arrêt sur la base de ces fiches. Les besoins nutritionnels sont à adapter avec votre soignant.",
      "Personal references supplied for confirmation with Dr. Brauer and your care team. Your prescription takes priority: do not change doses or stop dates based on these cards. Confirm your individual nutrition needs with your clinician.",
    )}</p>
    <Accordion type="multiple">
      {JOURNAL_CARE_GUIDES.map(guide => {
        const Icon = icons[guide.id as keyof typeof icons] ?? BookOpen;
        return <AccordionItem key={guide.id} value={guide.id}>
          <AccordionTrigger className="gap-3"><Icon className="size-5 shrink-0 text-primary" /><span className="min-w-0 flex-1 font-bold">{guide.title[lang]}</span></AccordionTrigger>
          <AccordionContent><ul className="space-y-3 pl-8">{guide.lines.map((line, index) => <li key={index} className="text-sm leading-relaxed">{line[lang]}</li>)}</ul></AccordionContent>
        </AccordionItem>;
      })}
    </Accordion>
  </section>;
}