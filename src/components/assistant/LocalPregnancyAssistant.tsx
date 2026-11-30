import { useMemo, useRef, useState } from "react";
import { MessageCircleHeart, Send, NotebookPen } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { usePregnancy } from "@/hooks/use-profile";
import { useInsertRow, useRows } from "@/lib/db";
import { formatDateTime } from "@/lib/pregnancy";
import { answer, greeting, type BrainAnswer, type BrainContext, type Intent } from "@/utils/localPregnancyBrain";
import { tr, useLang, localize } from "@/lib/i18n";

const PROMPTS: { label: string; intent: Intent }[] = [
  { label: "Bébé cette semaine", intent: "week" },
  { label: "Préparer mon prochain RDV", intent: "appointment" },
  { label: "Symptômes & conseils", intent: "symptoms" },
  { label: "Valise maternité", intent: "bag" },
  { label: "Questions pour le médecin", intent: "doctor" },
  { label: "Conseils FIV & suivi", intent: "ivf" },
  { label: "Nutrition & hydratation", intent: "nutrition" },
];

interface Msg { id: number; question: string; reply: BrainAnswer }

export function LocalPregnancyAssistant({ triggerClassName }: { triggerClassName?: string }) {
  const lang = useLang();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState("");
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const idRef = useRef(0);
  const endRef = useRef<HTMLDivElement>(null);
  const { week, momName, dadName } = usePregnancy();
  const appts = useRows("appointments", { orderBy: "scheduled_at", ascending: true });
  const contacts = useRows("medical_contacts");
  const notes = useRows("notebook_notes");
  const saveNote = useInsertRow("notebook_notes", tr("Ajouté au Carnet de notes"));

  const ctx = useMemo<BrainContext>(() => {
    const now = Date.now();
    const next = (appts.data ?? []).find((a) => !a.is_completed && new Date(a.scheduled_at).getTime() >= now);
    return {
      week, momName, dadName,
      nextStep: next ? { title: next.title, when: formatDateTime(next.scheduled_at), doctor: next.doctor_name, location: next.location } : null,
      contacts: (contacts.data ?? []).map((c) => ({ name: c.name, type: c.type, phone: c.phone, clinic: c.clinic })),
      notesCount: notes.data?.length ?? 0,
    };
  }, [week, momName, dadName, appts.data, contacts.data, notes.data, lang]);

  const ask = (question: string, intent?: Intent) => {
    const q = question.trim();
    if (!q) return;
    setMsgs((m) => [...m, { id: ++idRef.current, question: q, reply: answer(q, ctx, intent) }]);
    setInput("");
    setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  return (
    <>
      <Button variant="ghost" size="icon" onClick={() => setOpen(true)} aria-label={tr("Assistant grossesse")} className={triggerClassName}>
        <MessageCircleHeart className="size-5" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="flex max-h-[90dvh] flex-col gap-3 rounded-t-3xl">
          <SheetHeader>
            <SheetTitle className="font-display text-xl">{tr("Assistant Grossesse & FIV")}</SheetTitle>
            <SheetDescription>{tr("Fonctionne sur l'appareil, sans internet. Ne remplace pas un avis médical.")}</SheetDescription>
          </SheetHeader>
          <div className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4">
            <div className="rounded-2xl bg-primary/10 p-4 text-sm leading-relaxed">{localize(greeting(ctx))}</div>
            <div className="grid grid-cols-2 gap-2">
              {PROMPTS.map((p) => (
                <button key={tr(p.label)} onClick={() => ask(tr(p.label), p.intent)} className="rounded-full border bg-card px-3 py-2 text-xs font-semibold hover:bg-accent">
                  {tr(p.label)}
                </button>
              ))}
            </div>
            {msgs.map((m) => {
              const reply = answer(m.question, ctx, m.reply.intent);
              return (
              <div key={m.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground">{localize(m.question)}</p>
                <div className="max-w-[95%] rounded-2xl rounded-bl-sm border bg-card p-3 text-sm">
                  <p className="mb-1 font-bold">{localize(reply.title)}</p>
                  <p className="whitespace-pre-line leading-relaxed">{localize(reply.text)}</p>
                  <Button size="sm" variant="outline" className="mt-3" disabled={saveNote.isPending}
                    onClick={() => saveNote.mutate({ title: tr(reply.title), content: tr(reply.text), category: "Assistant", pregnancy_week: week } as never)}>
                    <NotebookPen className="size-4" /> {tr("Enregistrer dans le Carnet")}</Button>
                </div>
              </div>
            ); })}
            <div ref={endRef} />
          </div>
          <form className="flex gap-2 px-4 pb-4" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
            <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder={tr("Posez votre question… / Ask anything…")} />
            <Button type="submit" size="icon" aria-label={tr("Envoyer")}><Send className="size-4" /></Button>
          </form>
        </SheetContent>
      </Sheet>
    </>
  );
}
