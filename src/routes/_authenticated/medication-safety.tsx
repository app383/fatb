import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, Download, Search, X, ShieldCheck, TriangleAlert, CircleX, Pill, BookOpen } from "lucide-react";
import { jsPDF } from "jspdf";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/app/PageHeader";
import { useLang } from "@/lib/i18n";
import { filterSafetyEntries, safetyDisclaimer, safetySummaryLines, tierLabels, SAFETY_DATA_VERSION, type SafetyTier, type SafetyEntry } from "@/lib/content/medication-safety";

const title = "Sécurité Médicaments & Santé — Maman & Bébé";
const description = "Repères bilingues sur les médicaments, la grossesse et la FIV, précautions santé et synthèse pour votre équipe soignante.";
export const Route = createFileRoute("/_authenticated/medication-safety")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: MedicationSafetyPage,
});

const tierStyle: Record<SafetyTier, string> = {
  safe: "text-success bg-success-container border-success/25",
  caution: "text-safety-caution bg-safety-caution-container border-safety-caution/25",
  avoid: "text-alert bg-alert-container border-alert/25",
};
const tierIcons = { safe: ShieldCheck, caution: TriangleAlert, avoid: CircleX };

function MedicationSafetyPage() {
  const lang = useLang();
  const text = (fr: string, en: string) => lang === "fr" ? fr : en;
  const [section, setSection] = useState<SafetyEntry["section"]>("medications");
  const [queries, setQueries] = useState({ medications: "", guide: "" });
  const [tier, setTier] = useState<SafetyTier | "all">("all");
  const [exporting, setExporting] = useState(false);
  const results = filterSafetyEntries(section, queries[section], tier);

  function exportPdf() {
    setExporting(true);
    try {
      const doc = new jsPDF();
      doc.setFontSize(15);
      doc.text(text("Maman & Bébé — Médicaments & Santé", "Maman & Bébé — Medication & Health"), 18, 18);
      doc.setFontSize(10);
      let y = 28;
      // Local bundled reference data only; never exports Wallet or account data.
      for (const line of safetySummaryLines(lang)) {
        const clean = line.replace(/[“”]/g, '"').replace(/[’]/g, "'").replace(/[–—]/g, "-").replace(/≥/g, ">=").replace(/µ/g, "u");
        const lines = doc.splitTextToSize(clean, 174) as string[];
        for (const wrapped of lines) {
          if (y > 275) { doc.addPage(); y = 20; }
          doc.text(wrapped, 18, y); y += 5;
        }
        y += 3;
      }
      doc.save(`medication-health-safety-${lang}.pdf`);
    } catch {
      toast.error(text("Impossible de générer le PDF.", "Could not generate the PDF."));
    } finally { setExporting(false); }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5 pb-10 animate-rise">
      <Button asChild variant="ghost" size="sm"><Link to="/today"><ArrowLeft className="size-4" />{text("Accueil", "Home")}</Link></Button>
      <PageHeader title={text("Sécurité Médicaments & Santé", "Medication & Health Safety")} subtitle={text("Grossesse · FIV · Consultation", "Pregnancy · IVF · Clinic visit")} action={<Button variant="outline" size="icon" onClick={exportPdf} disabled={exporting} aria-label={text("Télécharger la synthèse PDF", "Download safety summary PDF")} title={text("Télécharger la synthèse PDF", "Download safety summary PDF")}><Download className="size-5" /></Button>} />
      <aside className="flex gap-3 border-l-4 border-safety-caution bg-safety-caution-container p-4 text-sm text-foreground">
        <TriangleAlert className="mt-0.5 size-5 shrink-0 text-safety-caution" aria-hidden="true" />
        <p>{safetyDisclaimer[lang]}</p>
      </aside>
      <Tabs value={section} onValueChange={value => { if (value === "medications" || value === "guide") { setSection(value); setTier("all"); } }}>
        <TabsList className="grid h-auto w-full grid-cols-2">
          <TabsTrigger value="medications" className="min-h-12 gap-2 whitespace-normal text-xs sm:text-sm"><Pill className="size-4 shrink-0" />{text("Médicaments & Sécurité", "Medications & Safety")}</TabsTrigger>
          <TabsTrigger value="guide" className="min-h-12 gap-2 whitespace-normal text-xs sm:text-sm"><BookOpen className="size-4 shrink-0" />{text("Guide & Précautions", "Guide & Precautions")}</TabsTrigger>
        </TabsList>
      </Tabs>
      <div className="relative">
        <Search className="absolute left-3 top-3 size-5 text-muted-foreground" aria-hidden="true" />
        <Input className="h-11 pl-10 pr-12" value={queries[section]} onChange={event => setQueries(previous => ({ ...previous, [section]: event.target.value }))} aria-label={text("Rechercher dans le guide santé", "Search the health guide")} placeholder={section === "medications" ? text("Nom US ou français, traitement…", "US or French name, medication…") : text("Aliments, peau, voyage, symptômes…", "Food, skincare, travel, symptoms…")} />
        {queries[section] && <Button variant="ghost" size="icon" className="absolute right-0 top-0 h-11 w-11" onClick={() => setQueries(previous => ({ ...previous, [section]: "" }))} aria-label={text("Effacer la recherche", "Clear search")} title={text("Effacer la recherche", "Clear search")}><X className="size-4" /></Button>}
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2" aria-label={text("Filtrer par précaution", "Filter by safety tier")}>
        <Button variant="outline" size="sm" className="shrink-0 rounded-full" aria-pressed={tier === "all"} onClick={() => setTier("all")}>{text("Tous", "All")}</Button>
        {(["safe", "caution", "avoid"] as const).map(value => { const Icon = tierIcons[value]; return <Button key={value} variant="outline" size="sm" className={`shrink-0 rounded-full ${tierStyle[value]} ${tier === value ? "ring-2 ring-ring ring-offset-2 ring-offset-background" : ""}`} aria-pressed={tier === value} onClick={() => setTier(value)}><Icon className="size-4" />{tierLabels[value][lang]}</Button>; })}
      </div>
      <p role="status" className="text-xs text-muted-foreground">{results.length} {text("repères", "entries")}</p>
      <section className="space-y-3" aria-label={section === "medications" ? text("Médicaments", "Medications") : text("Précautions", "Precautions")}>
        {results.map(item => { const Icon = tierIcons[item.tier]; return (
          <article key={item.id} className="rounded-lg border border-border bg-card p-4">
            <div className="flex items-start gap-3">
              <span className={`grid size-9 shrink-0 place-items-center rounded-lg ${tierStyle[item.tier]}`}><Icon className="size-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1"><h2 className="font-sans text-sm font-bold leading-snug break-words">{item.names}</h2><p className="mt-1 text-xs text-muted-foreground">{item.category[lang]}</p></div>
              <span className={`max-w-24 shrink-0 rounded-md border px-2 py-1 text-center text-xs font-bold ${tierStyle[item.tier]}`}>{tierLabels[item.tier][lang]}</span>
            </div>
            <p className="mt-3 text-sm leading-relaxed">{item.notes[lang]}</p>
            <p className="mt-3 border-t border-border pt-3 text-xs leading-relaxed text-muted-foreground">{item.regulatory[lang]}</p>
            <a href={item.source} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex min-h-8 items-center text-xs font-semibold text-primary underline underline-offset-4">{text("Référence médicale", "Medical reference")} ↗</a>
          </article>
        ); })}
        {results.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{text("Aucun résultat pour cette recherche et ce filtre.", "No results for this search and filter.")}</p>}
      </section>
      <footer className="border-t border-border pt-4 text-xs leading-relaxed text-muted-foreground">
        <p>{text("Les badges sont des repères de l’application, pas des catégories officielles FDA. La règle PLLR remplace les anciennes lettres par des informations détaillées sur le risque.", "Badges are app guidance, not official FDA categories. PLLR replaces the old letters with detailed risk information.")}</p>
        <a className="inline-flex min-h-8 items-center underline" href="https://www.fda.gov/drugs/labeling-information-drug-products/questions-and-answers-pregnancy-and-lactation-labeling-rule" target="_blank" rel="noopener noreferrer">FDA / PLLR ↗</a>
        <p>{text("Version des repères", "Reference version")}: {SAFETY_DATA_VERSION}</p>
      </footer>
    </div>
  );
}