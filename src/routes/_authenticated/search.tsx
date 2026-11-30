import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Search, X, Sparkles } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/app/PageHeader";
import { useRows } from "@/lib/db";
import { useLang } from "@/lib/i18n";
import { usePregnancy } from "@/hooks/use-profile";
import { formatDateTime } from "@/lib/pregnancy";
import { isIdCard } from "@/lib/wallet-pin";
import { safetyEntries, tierLabels } from "@/lib/content/medication-safety";
import { FETAL_WEEKS } from "@/data/fetalDevelopmentWeeks";
import { searchDocs, type SearchDoc, type SearchKind } from "@/lib/smart-search";
import { answer, detectIntent, type BrainContext } from "@/utils/localPregnancyBrain";

const title = "Recherche intelligente — Maman & Bébé";
const description = "Recherche gratuite sur l'appareil dans vos notes, contacts, rendez-vous, cartes et guides de grossesse.";
export const Route = createFileRoute("/_authenticated/search")({
  head: () => ({ meta: [{ title }, { name: "description", content: description }, { property: "og:title", content: title }, { property: "og:description", content: description }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: SmartSearch,
});

function SmartSearch() {
  const lang = useLang();
  const t = (fr: string, en: string) => (lang === "fr" ? fr : en);
  const [q, setQ] = useState("");
  const { week, momName, dadName } = usePregnancy();
  const notes = useRows("notebook_notes");
  const contacts = useRows("medical_contacts");
  const appts = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const wallet = useRows("wallet_documents");
  const checklist = useRows("checklist_items");

  const docs = useMemo<SearchDoc[]>(() => [
    ...(notes.data ?? []).map(n => ({ id: n.id, kind: "note" as const, title: n.title || t("Sans titre", "Untitled"), body: `${n.content} ${n.category}`, to: "/journal" })),
    ...(contacts.data ?? []).map(c => ({ id: c.id, kind: "contact" as const, title: c.name, body: `${c.clinic} ${c.type} ${c.phone} ${c.email} ${c.address} ${c.notes}`, to: "/journal" })),
    ...(appts.data ?? []).map(a => ({ id: a.id, kind: "appointment" as const, title: a.title, body: `${formatDateTime(a.scheduled_at)} ${a.doctor_name} ${a.location}`, to: "/agenda" })),
    // ID cards stay behind the wallet PIN: never indexed here.
    ...(wallet.data ?? []).filter(w => !isIdCard(w.document_type)).map(w => ({ id: w.id, kind: "wallet" as const, title: w.title, body: `${w.holder_name} ${w.plan_type} ${w.document_type}`, to: "/wallet" })),
    ...(checklist.data ?? []).map(c => ({ id: c.id, kind: "checklist" as const, title: c.title, body: `${c.category} ${c.is_checked ? t("fait", "done") : ""}`, to: "/checklist" })),
    ...safetyEntries.map(s => ({ id: s.id, kind: "safety" as const, title: s.names, body: `${tierLabels[s.tier][lang]} ${s.category[lang]} ${s.notes[lang]}`, to: "/medication-safety" })),
    ...FETAL_WEEKS.map(w => ({ id: `w${w.week}`, kind: "week" as const, title: `${t("Semaine", "Week")} ${w.week} — ${w.sizeComparison}`, body: w.audioScriptFr, to: "/week" })),
  ], [notes.data, contacts.data, appts.data, wallet.data, checklist.data, lang]);

  const hits = useMemo(() => searchDocs(q, docs), [q, docs]);
  const smart = useMemo(() => {
    if (q.trim().length < 3 || detectIntent(q) === "unknown") return null;
    const now = Date.now();
    const next = (appts.data ?? []).find(a => !a.is_completed && new Date(a.scheduled_at).getTime() >= now);
    const ctx: BrainContext = { week, momName, dadName, nextStep: next ? { title: next.title, when: formatDateTime(next.scheduled_at), doctor: next.doctor_name, location: next.location } : null, contacts: (contacts.data ?? []).map(c => ({ name: c.name, type: c.type, phone: c.phone, clinic: c.clinic })), notesCount: notes.data?.length ?? 0 };
    return answer(q, ctx);
  }, [q, week, momName, dadName, appts.data, contacts.data, notes.data, lang]);

  const label: Record<SearchKind, string> = { note: t("Note", "Note"), contact: t("Contact", "Contact"), appointment: t("Rendez-vous", "Appointment"), wallet: t("Carte", "Card"), checklist: t("Liste", "Checklist"), safety: t("Médicament", "Medication"), week: t("Grossesse", "Pregnancy") };

  return (
    <div className="space-y-4">
      <PageHeader title={t("Recherche intelligente", "Smart search")} subtitle={t("Gratuite, privée et hors ligne : tout reste sur votre appareil.", "Free, private and offline: everything stays on your device.")} />
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input autoFocus value={q} onChange={e => setQ(e.target.value)} placeholder={t("Ex. paracétamol, sage-femme, valise, semaine 20…", "E.g. paracetamol, midwife, bag, week 20…")} aria-label={t("Rechercher", "Search")} className="h-12 pl-9 pr-11" />
        {q && <Button variant="ghost" size="icon" className="absolute right-0 top-0 h-12 w-11" onClick={() => setQ("")} aria-label={t("Effacer la recherche", "Clear search")}><X className="size-4" /></Button>}
      </div>
      {smart && (
        <div className="card-soft space-y-1 p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-primary"><Sparkles className="size-4" />{smart.title}</p>
          <p className="whitespace-pre-wrap text-sm">{smart.text}</p>
        </div>
      )}
      {q.trim() && hits.length === 0 && !smart && <p className="py-10 text-center text-sm text-muted-foreground">{t("Aucun résultat.", "No results.")}</p>}
      <ul className="space-y-2">
        {hits.map(h => (
          <li key={`${h.kind}-${h.id}`}>
            <Link to={h.to} className="card-soft block p-3 transition hover:border-primary/40">
              <span className="text-xs font-semibold uppercase text-primary">{label[h.kind]}</span>
              <span className="block truncate font-bold">{h.title}</span>
              <span className="line-clamp-2 text-sm text-muted-foreground">{h.body}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
