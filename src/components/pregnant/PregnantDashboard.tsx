import type { LucideIcon } from "lucide-react";
import {
  Activity, Baby, Ban, Building2, CalendarDays, Check, CheckCircle2, ClipboardCheck,
  Droplets, Gift, HeartHandshake, HeartPulse, Hospital, Mail, MapPin, Microscope,
  Package, Phone, Pill, ScanHeart, ShieldCheck, Stethoscope, Syringe, TriangleAlert,
  UserRound,
} from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ProfileAvatar } from "@/components/app/ProfileAvatar";
import { DailyMedicationChecklist } from "@/components/pregnant/DailyMedicationChecklist";
import { usePregnancy, useProfile, useUpdateProfile } from "@/hooks/use-profile";
import { formatDate, formatDateLong } from "@/lib/pregnancy";
import { tr, useLang } from "@/lib/i18n";
import {
  EAT_AND_DRINK_DAILY, PREGNANCY_CONFIRMATION, PREGNANCY_CONTACTS, PREGNANCY_TIMELINE,
  STRICTLY_AVOID, pregnancyTimelineKey, togglePregnancyTimelineTask,
} from "@/lib/content/pregnant-dashboard";

const contactIcons: Record<string, LucideIcon> = {
  clinic: Stethoscope, shield: ShieldCheck, nurse: UserRound, hospital: Hospital,
  maternity: HeartHandshake, pump: Package, baby: Baby,
};
const timelineIcons: Record<string, LucideIcon> = {
  blood: Droplets, scan: ScanHeart, weaning: Syringe, visit: Stethoscope,
  anatomy: Microscope, labs: ClipboardCheck, gift: Gift, hospital: Hospital,
  delivery: HeartPulse, baby: Baby, postpartum: HeartHandshake,
};
const mapsUrl = (address: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;

export function PregnantDashboard() {
  const lang = useLang() === "en" ? "EN" : "FR";
  const p = usePregnancy();
  const profile = useProfile();
  const update = useUpdateProfile();
  const completed = profile.data?.achieved_milestone_ids ?? [];

  return (
    <div className="space-y-6">
      <section className="hero-gradient overflow-hidden rounded-3xl p-5 sm:p-6" aria-labelledby="confirmed-pregnancy-heading">
        <div className="flex flex-col items-center gap-4 text-center sm:flex-row sm:text-left">
          <div className="rounded-full bg-card/70 p-1.5 shadow-soft"><ProfileAvatar size={82} /></div>
          <div className="min-w-0">
            <p className="flex items-center justify-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-primary-foreground/80 sm:justify-start"><HeartPulse className="size-4" />{tr("Grossesse confirmée", "Pregnancy confirmed")}</p>
            <h2 id="confirmed-pregnancy-heading" className="mt-1 text-2xl sm:text-3xl">{p.momName}</h2>
            <p className="mt-1 text-sm font-semibold">{formatDateLong(PREGNANCY_CONFIRMATION.date)} · {PREGNANCY_CONFIRMATION.age[lang]}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <div className="rounded-2xl bg-card/85 p-4 text-card-foreground shadow-soft sm:col-span-2">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><CalendarDays className="size-4" />{tr("Prochain rendez-vous", "Next appointment")}</p>
            <p className="mt-2 font-display text-lg">{formatDate(PREGNANCY_CONFIRMATION.nextAppointment)} · {PREGNANCY_CONFIRMATION.nextAppointmentAge[lang]}</p>
            <p className="mt-1 text-sm">{tr("Prise de sang Bêta-hCG #2 à RMA East Side", "Repeat Beta-hCG Blood Test #2 at RMA East Side")}</p>
          </div>
          <div className="rounded-2xl bg-card/70 p-4 text-card-foreground">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{tr("Transfert FIV", "IVF transfer")}</p>
            <p className="mt-2 text-sm font-semibold">{formatDate(p.transfer)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{tr("Blastocyste euploïde de J5", "Day-5 Euploid Blastocyst")}</p>
          </div>
          <div className="rounded-2xl bg-card/70 p-4 text-card-foreground">
            <p className="text-xs font-bold uppercase tracking-wider text-primary">{tr("Date prévue d'accouchement", "Estimated due date")}</p>
            <p className="mt-2 text-sm font-semibold">{formatDateLong(p.due)}</p>
            <p className="mt-1 text-xs text-muted-foreground">{tr("DDR équivalente", "Equivalent LMP")} · {formatDate(PREGNANCY_CONFIRMATION.equivalentLmp)}</p>
          </div>
        </div>
      </section>

      <DailyMedicationChecklist />

      <section className="space-y-3" aria-labelledby="pregnancy-contacts-heading">
        <div className="flex items-start gap-3 px-1">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-primary"><Phone className="size-5" /></span>
          <div>
            <h2 id="pregnancy-contacts-heading" className="text-xl">{tr("Contacts & quand appeler", "Contacts & when to call")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("Tous vos numéros utiles, au même endroit.", "Every important number, in one place.")}</p>
          </div>
        </div>
        <div className="card-soft px-4 py-1 sm:px-5">
          <Accordion type="multiple">
            {PREGNANCY_CONTACTS.map(contact => {
              const Icon = contactIcons[contact.icon] ?? Phone;
              return (
                <AccordionItem key={contact.id} value={contact.id} className="border-border">
                  <AccordionTrigger className="gap-3 py-4 hover:no-underline">
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-muted text-primary"><Icon className="size-5" /></span>
                    <span className="min-w-0 flex-1">
                      {contact.badge && <span className="mb-1 block text-[10px] font-bold tracking-wider text-primary">{contact.badge[lang]}</span>}
                      <span className="block text-sm font-bold leading-snug">{contact.name[lang]}</span>
                      {contact.phones[0] && <span className="mt-1 block text-xs font-normal text-muted-foreground">{contact.phones[0].display}</span>}
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="space-y-4 pl-0 sm:pl-[52px]">
                    <div>
                      <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-primary"><CalendarDays className="size-4" />{tr("Quand contacter", "When to contact")}</p>
                      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{contact.when[lang]}</p>
                    </div>
                    {contact.address && <a href={mapsUrl(contact.address)} target="_blank" rel="noreferrer" className="flex min-h-11 items-start gap-2 text-sm text-primary underline underline-offset-4"><MapPin className="mt-0.5 size-4 shrink-0" /><span>{contact.address}</span></a>}
                    <div className="flex flex-wrap gap-2">
                      {contact.phones.map(entry => <Button key={entry.tel} asChild variant="soft" size="sm" className="h-auto min-h-11 whitespace-normal text-left"><a href={`tel:${entry.tel}`} aria-label={`${entry.label[lang]} ${entry.display}`}><Phone className="size-4 shrink-0" /><span><span className="block text-[10px] font-normal">{entry.label[lang]}</span><span className="font-bold">{entry.display}</span></span></a></Button>)}
                      {contact.email && <Button asChild variant="outline" size="sm"><a href={`mailto:${contact.email}`}><Mail className="size-4" />{contact.email}</a></Button>}
                    </div>
                    {contact.urgent && <div className="flex items-start gap-3 rounded-2xl bg-alert-container p-4 text-alert"><TriangleAlert className="mt-0.5 size-5 shrink-0" /><p className="text-xs font-semibold leading-relaxed">{contact.urgent[lang]}</p></div>}
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        </div>
      </section>

      <section className="space-y-4" aria-labelledby="pregnancy-timeline-heading">
        <div className="flex items-start gap-3 px-1">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-primary"><ClipboardCheck className="size-5" /></span>
          <div>
            <h2 id="pregnancy-timeline-heading" className="text-xl">{tr("Étapes jusqu'à bébé", "Step-by-step timeline to baby")}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{tr("Cochez chaque étape : la progression reste synchronisée.", "Check each step: progress stays in sync.")}</p>
          </div>
        </div>
        <ol className="space-y-3">
          {PREGNANCY_TIMELINE.map((entry, index) => {
            const checked = completed.includes(pregnancyTimelineKey(entry.id));
            const Icon = timelineIcons[entry.icon] ?? CalendarDays;
            return (
              <li key={entry.id} className={`card-soft relative p-4 sm:p-5 ${checked ? "bg-accent" : ""}`}>
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-muted text-primary"><Icon className="size-5" /></span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-xs font-bold text-primary">{entry.date[lang]}</p>
                      <span className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${checked ? "bg-success-container text-success" : "bg-muted text-muted-foreground"}`}>{checked ? tr("TERMINÉ", "DONE") : tr("À FAIRE", "TO DO")}</span>
                    </div>
                    <h3 className={`mt-2 text-base font-bold ${checked ? "text-muted-foreground" : ""}`}>{entry.title[lang]}</h3>
                    {entry.details.length > 0 && <ul className="mt-2 space-y-1.5">{entry.details.map((detail, detailIndex) => <li key={detailIndex} className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground"><span className="mt-2 size-1 shrink-0 rounded-full bg-primary" />{detail[lang]}</li>)}</ul>}
                    <label className="mt-3 flex min-h-11 w-fit cursor-pointer items-center gap-2 text-sm font-semibold">
                      <Checkbox aria-label={`${tr("Marquer l'étape", "Check step")} ${index + 1}`} className="size-5" checked={checked} disabled={!profile.data || update.isPending} onCheckedChange={() => update.mutate({ achieved_milestone_ids: togglePregnancyTimelineTask(completed, entry.id) })} />
                      {checked ? tr("Étape terminée", "Step completed") : tr("Marquer comme terminé", "Mark as completed")}
                    </label>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="space-y-4" aria-labelledby="nutrition-safety-heading">
        <div className="flex items-start gap-3 px-1">
          <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-accent text-primary"><Pill className="size-5" /></span>
          <div><h2 id="nutrition-safety-heading" className="text-xl">{tr("Nutrition & sécurité", "Nutrition & things not to do")}</h2><p className="mt-1 text-sm text-muted-foreground">{tr("Des repères simples pour chaque jour.", "Simple daily guidance at a glance.")}</p></div>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <section className="card-soft bg-success-container p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-lg text-success"><CheckCircle2 className="size-5" />{tr("À consommer chaque jour", "Eat & drink daily")}</h3>
            <ul className="mt-4 space-y-3">{EAT_AND_DRINK_DAILY.map((item, index) => <li key={index} className="flex items-start gap-3 text-sm leading-relaxed"><Check className="mt-0.5 size-4 shrink-0 text-success" />{item[lang]}</li>)}</ul>
          </section>
          <section className="card-soft bg-alert-container p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-lg text-alert"><Ban className="size-5" />{tr("À éviter strictement", "Strictly avoid")}</h3>
            <ul className="mt-4 space-y-3">{STRICTLY_AVOID.map((item, index) => <li key={index} className="flex items-start gap-3 text-sm leading-relaxed"><Ban className="mt-0.5 size-4 shrink-0 text-alert" />{item[lang]}</li>)}</ul>
          </section>
        </div>
      </section>

      <p className="flex items-start gap-2 px-2 text-xs leading-relaxed text-muted-foreground"><Activity className="mt-0.5 size-4 shrink-0" />{tr("Calendrier et informations fournis à titre de repère : confirmez les soins, médicaments, contacts et garanties avec votre équipe médicale et vos assureurs. Les montants et avantages indiqués ne sont pas garantis.", "This supplied schedule is for reference: confirm care, medication, contacts, and coverage with your medical team and insurers. Listed amounts and benefits are not guaranteed.")}</p>
      <div className="flex items-center justify-center gap-2 pb-2 text-xs text-muted-foreground"><Building2 className="size-4" />{tr("RMA → Elmhurst · parcours coordonné", "RMA → Elmhurst · coordinated care")}</div>
    </div>
  );
}
