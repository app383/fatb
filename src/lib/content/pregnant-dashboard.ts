export type DashboardText = { FR: string; EN: string };
export type DashboardLang = keyof DashboardText;

export const PREGNANCY_CONFIRMATION = {
  date: "2026-11-27",
  age: { FR: "4 SA + 0 j", EN: "4w 0d" },
  nextAppointment: "2026-12-01",
  nextAppointmentAge: { FR: "4 SA + 4 j", EN: "4w 4d" },
  equivalentLmp: "2026-10-30",
} as const;

export const IVF_ARCHIVE_PIN = "1998";
export const isIvfArchivePin = (value: string) => value === IVF_ARCHIVE_PIN;

export interface MedicationScheduleEntry {
  id: "estrace-morning" | "estrace-evening" | "pio-nightly";
  time: DashboardText;
  title: DashboardText;
  detail: DashboardText;
  kind: "pill" | "injection";
}

export const DAILY_MEDICATIONS: MedicationScheduleEntry[] = [
  {
    id: "estrace-morning",
    time: { FR: "8 h 00", EN: "8:00 AM" },
    title: { FR: "Estrace 2 mg + vitamine prénatale", EN: "Estrace 2 mg + prenatal vitamin" },
    detail: { FR: "1 comprimé + vitamine prénatale (400 µg ou plus d'acide folique)", EN: "1 tablet + prenatal vitamin (400+ mcg folic acid)" },
    kind: "pill",
  },
  {
    id: "estrace-evening",
    time: { FR: "20 h 00", EN: "8:00 PM" },
    title: { FR: "Estrace 2 mg", EN: "Estrace 2 mg" },
    detail: { FR: "1 comprimé", EN: "1 tablet" },
    kind: "pill",
  },
  {
    id: "pio-nightly",
    time: { FR: "Chaque soir · heure fixe", EN: "Nightly · fixed time" },
    title: { FR: "Progestérone dans l'huile (PIO) 1 mL · 50 mg IM", EN: "Progesterone in Oil (PIO) 1 mL · 50 mg IM" },
    detail: { FR: "Injection intramusculaire · alterner fesse gauche et droite", EN: "Intramuscular injection · alternate left and right glute" },
    kind: "injection",
  },
];

export interface PregnancyContact {
  id: string;
  icon: "clinic" | "shield" | "nurse" | "hospital" | "maternity" | "pump" | "baby";
  name: DashboardText;
  badge?: DashboardText;
  address?: string;
  phones: { label: DashboardText; display: string; tel: string }[];
  email?: string;
  when: DashboardText;
  urgent?: DashboardText;
}

const phone = (display: string, labelFR = "Appeler", labelEN = "Call", tel?: string) => ({
  label: { FR: labelFR, EN: labelEN }, display, tel: tel ?? display.replace(/[^+\d]/g, ""),
});

export const PREGNANCY_CONTACTS: PregnancyContact[] = [
  {
    id: "rma", icon: "clinic",
    name: { FR: "RMA of New York (East Side) — Dr Anate Brauer", EN: "RMA of New York (East Side) — Dr. Anate Brauer" },
    address: "635 Madison Ave, 10th Fl, New York, NY",
    phones: [],
    when: {
      FR: "Maintenant jusqu'aux semaines 8–10 : Bêta-hCG du 1er déc., échographies précoces (sem. 5–6 et 7–8), consignes de sevrage hormonal et envoi du dossier à Elmhurst.",
      EN: "Now through Weeks 8–10: Dec. 1 Beta-hCG, early viability ultrasounds (Weeks 5–6 and 7–8), hormone weaning instructions, and sending records to Elmhurst.",
    },
    urgent: {
      FR: "Appelez immédiatement la ligne de garde RMA en cas de saignement rouge vif imbibant une serviette, douleur pelvienne intense ou d'un seul côté, fièvre > 38 °C (100,4 °F), ou impossibilité de garder les liquides pendant 24 h.",
      EN: "Call RMA's on-call line immediately for bright red bleeding soaking a pad, severe or one-sided pelvic pain, fever above 100.4°F, or inability to keep fluids down for 24 hours.",
    },
  },
  {
    id: "progyny", icon: "shield",
    name: { FR: "Progyny Patient Care Advocate (PCA)", EN: "Progyny Patient Care Advocate (PCA)" },
    phones: [phone("866-960-3601")],
    when: {
      FR: "Maintenant jusqu'aux semaines 5–6 : confirmer la couverture Smart Cycle pour la Bêta-hCG #2 du 1er déc., les échographies RMA, les médicaments ProgynyRx (copay 30 $) et un an de cryoconservation des embryons restants.",
      EN: "Now through Weeks 5–6: confirm Smart Cycle coverage for the Dec. 1 Beta-hCG #2, early RMA ultrasounds, ProgynyRx medication fills ($30 copay), and one-year cryostorage for remaining frozen embryos.",
    },
  },
  {
    id: "healthy-beginnings", icon: "nurse",
    name: { FR: "32BJ Healthy Beginnings (WebTPA)", EN: "32BJ Healthy Beginnings (WebTPA)" },
    badge: { FR: "ÉTAPE 1 OBLIGATOIRE", EN: "MANDATORY STEP 1" },
    phones: [phone("866-266-8122")],
    when: {
      FR: "Semaines 5–6 (4–17 déc. 2026) : inscrire d'abord Fatou à ce programme gratuit de soutien infirmier. 32BJ exige cette inscription avant le Programme Maternité 32BJ.",
      EN: "Weeks 5–6 (Dec. 4–17, 2026): enroll Fatou in this free nurse support program FIRST. 32BJ requires Healthy Beginnings enrollment before Maternity Program registration.",
    },
  },
  {
    id: "elmhurst", icon: "hospital",
    name: { FR: "NYC Health + Hospitals/Elmhurst — maternité 32BJ choisie", EN: "NYC Health + Hospitals/Elmhurst — chosen 32BJ maternity hospital" },
    address: "79-01 Broadway, Elmhurst, NY 11373",
    phones: [
      phone("929-296-4249", "Ligne dédiée H+H 32BJ", "H+H 32BJ dedicated line"),
      phone("718-334-3150", "Santé des femmes / rendez-vous OB", "Women's Health / OB appointments"),
      phone("1-844-NYC-4NYC", "Autre numéro de rendez-vous", "Alternate appointment line", "1-844-692-4692"),
    ],
    when: {
      FR: "Semaines 7–8 (18–31 déc. 2026) : réserver la consultation prénatale des semaines 9–10 avec un OB/GYN ou une sage-femme. Aux 2e–3e trimestres : visite de la maternité, cours gratuits et préinscription de semaine 36.",
      EN: "Weeks 7–8 (Dec. 18–31, 2026): book the Weeks 9–10 prenatal intake with an OB/GYN or midwife. In Trimesters 2–3: hospital tour, free classes, and Week 36 pre-registration.",
    },
  },
  {
    id: "maternity-program", icon: "maternity",
    name: { FR: "32BJ Health Services — Programme Maternité", EN: "32BJ Health Services — Maternity Program" },
    badge: { FR: "ÉTAPE 2 OBLIGATOIRE", EN: "MANDATORY STEP 2" },
    phones: [phone("866-230-3225", "Lun–ven · 8 h 30–17 h", "Mon–Fri · 8:30 AM–5 PM")],
    when: {
      FR: "Semaines 8–10, impérativement avant la semaine 32 (11 juin 2027) : enregistrer Elmhurst et le nom du praticien pour les avantages prévus (accouchement 0 $, première visite 40 $, suivantes 0 $, soutien doula). Aux semaines 28–32 : choisir le pack bébé gratuit et les fournitures d'allaitement.",
      EN: "Weeks 8–10, with a hard deadline before Week 32 (June 11, 2027): register Elmhurst and the provider name for listed benefits ($0 delivery, $40 first prenatal visit, $0 follow-ups, and doula support). In Weeks 28–32: select the free baby gift package and nursing supplies.",
    },
  },
  {
    id: "edgepark", icon: "pump",
    name: { FR: "Edgepark — tire-laits 32BJ", EN: "Edgepark — 32BJ breast pumps" },
    phones: [phone("844-564-1007")], email: "cmsupport@edgepark.com",
    when: {
      FR: "Semaines 28–32 : commander les 2 tire-laits couverts avec la carte violette Anthem et les coordonnées du praticien Elmhurst.",
      EN: "Weeks 28–32: order the 2 covered breast pumps using the Anthem purple ID card and Elmhurst OB/midwife contact information.",
    },
  },
  {
    id: "newborn-enrollment", icon: "baby",
    name: { FR: "32BJ Member Services — inscription du nouveau-né", EN: "32BJ Member Services — newborn enrollment" },
    phones: [phone("800-551-3225", "Lun–ven 8 h 30–20 h · sam 9 h–17 h", "Mon–Fri 8:30 AM–8 PM · Sat 9 AM–5 PM")],
    when: {
      FR: "Dans les 30 jours après la naissance (août 2027) : envoyer le formulaire d'inscription de personne à charge et le justificatif de naissance pour une couverture rétroactive dès la naissance.",
      EN: "Within 30 days of birth (August 2027): submit the Dependent Enrollment Form and hospital proof of birth or birth certificate so baby is covered retroactively from birth.",
    },
  },
];

export interface PregnancyTimelineEntry {
  id: string;
  icon: "blood" | "scan" | "weaning" | "visit" | "anatomy" | "labs" | "gift" | "hospital" | "delivery" | "baby" | "postpartum";
  date: DashboardText;
  title: DashboardText;
  details: DashboardText[];
}

export const PREGNANCY_TIMELINE: PregnancyTimelineEntry[] = [
  {
    id: "beta-2", icon: "blood",
    date: { FR: "Mardi 1 déc. 2026 · 4 SA + 4 j", EN: "Tue, Dec. 1, 2026 · 4w 4d" },
    title: { FR: "Prise de sang Bêta-hCG #2 à RMA East Side", EN: "Repeat Beta-hCG Blood Test #2 at RMA East Side" },
    details: [{ FR: "Vérifier la hausse de la hCG, de l'œstradiol et de la progestérone.", EN: "Verify rising hCG, estradiol, and progesterone." }],
  },
  {
    id: "weeks-5-6", icon: "scan",
    date: { FR: "4–17 déc. 2026 · semaines 5–6", EN: "Dec. 4–17, 2026 · Weeks 5–6" },
    title: { FR: "Première échographie et inscriptions", EN: "First ultrasound and program enrollment" },
    details: [
      { FR: "Échographie précoce RMA #1 : confirmer le sac gestationnel dans l'utérus.", EN: "RMA Early Ultrasound #1: confirm the gestational sac in the uterus." },
      { FR: "Appeler WebTPA au 866-266-8122 pour Healthy Beginnings.", EN: "Call WebTPA at 866-266-8122 to enroll in Healthy Beginnings." },
      { FR: "Appeler Progyny au 866-960-3601 pour la cryoconservation des embryons restants.", EN: "Call Progyny at 866-960-3601 to confirm cryostorage for remaining embryos." },
    ],
  },
  {
    id: "weeks-7-8", icon: "scan",
    date: { FR: "18–31 déc. 2026 · semaines 7–8", EN: "Dec. 18–31, 2026 · Weeks 7–8" },
    title: { FR: "Échographie de vitalité et rendez-vous Elmhurst", EN: "Viability ultrasound and Elmhurst booking" },
    details: [
      { FR: "Échographie RMA #2 : confirmer les battements cardiaques et le terme du 6 août 2027.", EN: "RMA Viability Ultrasound #2: confirm heartbeat and the Aug. 6, 2027 due date." },
      { FR: "Appeler le 929-296-4249 ou le 718-334-3150 pour réserver la consultation des semaines 9–10.", EN: "Call 929-296-4249 or 718-334-3150 to book the Weeks 9–10 OB/GYN or midwife intake." },
    ],
  },
  {
    id: "weeks-8-10", icon: "weaning",
    date: { FR: "25 déc. 2026 – 14 janv. 2027 · semaines 8–10", EN: "Dec. 25, 2026 – Jan. 14, 2027 · Weeks 8–10" },
    title: { FR: "Sevrage hormonal, sortie RMA et transfert du dossier", EN: "Hormone weaning, RMA graduation, and records transfer" },
    details: [
      { FR: "Suivre exactement le sevrage Estrace et progestérone prescrit par le Dr Brauer.", EN: "Follow Dr. Brauer's exact Estrace and progesterone weaning schedule." },
      { FR: "Transférer le rapport PGT-A, le compte rendu du transfert et les échographies à Elmhurst.", EN: "Transfer the PGT-A euploid report, transfer summary, and early scans to Elmhurst." },
      { FR: "Appeler le 866-230-3225 pour enregistrer Elmhurst et le praticien auprès de 32BJ.", EN: "Call 866-230-3225 to register Elmhurst and the provider with 32BJ." },
    ],
  },
  {
    id: "weeks-11-13", icon: "visit",
    date: { FR: "15 janv. – 4 févr. 2027 · semaines 11–13", EN: "Jan. 15 – Feb. 4, 2027 · Weeks 11–13" },
    title: { FR: "Première consultation Elmhurst et échographie T1", EN: "First Elmhurst visit and first-trimester scan" },
    details: [
      { FR: "Visite prénatale et clarté nucale ; demander si la NIPT est utile après PGT-A euploïde. Copays annoncés : 40 $ puis 0 $.", EN: "Prenatal visit and Nuchal Translucency scan; ask whether NIPT is needed after PGT-A euploid status. Listed copays: $40 first visit, then $0." },
      { FR: "Planifier un contrôle dentaire dans le réseau 32BJ.", EN: "Schedule a routine dental checkup under the 32BJ dental network." },
    ],
  },
  {
    id: "anatomy", icon: "anatomy",
    date: { FR: "2 avr. 2027 · semaine 22", EN: "Apr. 2, 2027 · Week 22" },
    title: { FR: "Échographie morphologique du 2e trimestre", EN: "Second-trimester anatomy ultrasound" },
    details: [],
  },
  {
    id: "weeks-24-28", icon: "labs",
    date: { FR: "16 avr. – 20 mai 2027 · semaines 24–28", EN: "Apr. 16 – May 20, 2027 · Weeks 24–28" },
    title: { FR: "Dépistage du diabète gestationnel et bilans du 3e trimestre", EN: "Gestational diabetes screening and third-trimester labs" },
    details: [],
  },
  {
    id: "before-week-32", icon: "gift",
    date: { FR: "Avant le 11 juin 2027 · limite semaine 32", EN: "Before June 11, 2027 · Week 32 cutoff" },
    title: { FR: "Prestations 32BJ, tire-laits et cours", EN: "32BJ benefits, breast pumps, and classes" },
    details: [
      { FR: "Confirmer l'inscription au Programme Maternité et choisir le pack bébé au 866-230-3225.", EN: "Confirm Maternity Program registration and claim the baby gear package at 866-230-3225." },
      { FR: "Commander 2 tire-laits via Edgepark au 844-564-1007.", EN: "Order 2 breast pumps through Edgepark at 844-564-1007." },
      { FR: "Réserver les cours et la visite de la maternité au 929-296-4249.", EN: "Book free birthing/newborn classes and the maternity tour at 929-296-4249." },
    ],
  },
  {
    id: "week-36", icon: "hospital",
    date: { FR: "9 juil. 2027 · semaine 36", EN: "July 9, 2027 · Week 36" },
    title: { FR: "Visites hebdomadaires et préparation de l'accouchement", EN: "Weekly visits and delivery preparation" },
    details: [
      { FR: "Préinscription Elmhurst et consultation d'anesthésie.", EN: "Elmhurst hospital pre-registration and anesthesia consult." },
      { FR: "Donner au partenaire un préavis employeur de 30 jours pour le congé familial payé NYS (PFL).", EN: "Submit the partner's 30-day employer notice for NYS Paid Family Leave bonding time." },
    ],
  },
  {
    id: "delivery", icon: "delivery",
    date: { FR: "16 juil. – 13 août 2027 · cible 6 août · semaine 40", EN: "July 16 – Aug. 13, 2027 · target Aug. 6 · Week 40" },
    title: { FR: "Accouchement à NYC Health + Hospitals/Elmhurst", EN: "Delivery at NYC Health + Hospitals/Elmhurst" },
    details: [{ FR: "Copay hôpital/accouchement annoncé : 0 $ ; NICU niveau III, Baby-Friendly et soutien lactation gratuit 7 jours.", EN: "Listed hospital admission/delivery copay: $0; Level III NICU, Baby-Friendly, and free 7-day lactation support." }],
  },
  {
    id: "newborn-30-days", icon: "baby",
    date: { FR: "Dans les 30 jours après la naissance · août 2027", EN: "Within 30 days of birth · August 2027" },
    title: { FR: "Ajouter le bébé au 32BJ Health Fund", EN: "Add the newborn to the 32BJ Health Fund" },
    details: [{ FR: "Appeler le 800-551-3225 pour l'inscription du nouveau-né.", EN: "Call 800-551-3225 to enroll the newborn." }],
  },
  {
    id: "postpartum-45-days", icon: "postpartum",
    date: { FR: "Dans les 45 jours après la naissance", EN: "Within 45 days of birth" },
    title: { FR: "Contrôle post-partum de Fatou à Elmhurst", EN: "Fatou's postpartum checkup at Elmhurst" },
    details: [{ FR: "Consultation annoncée comme couverte à 100 %.", EN: "Listed as 100% covered." }],
  },
];

export const pregnancyTimelineKey = (id: string) => `pregnant-timeline:${id}`;
export function togglePregnancyTimelineTask(completed: string[], id: string): string[] {
  const key = pregnancyTimelineKey(id);
  return completed.includes(key) ? completed.filter(value => value !== key) : [...completed, key];
}

export const EAT_AND_DRINK_DAILY: DashboardText[] = [
  { FR: "Folates 400–600 µg : vitamine prénatale, légumes verts, lentilles et avocat.", EN: "Folate 400–600 mcg: prenatal vitamin, leafy greens, lentils, and avocado." },
  { FR: "Fer 27 mg + vitamine C pour soutenir l'absorption.", EN: "Iron 27 mg + vitamin C to support absorption." },
  { FR: "Protéines 70–100 g par jour.", EN: "Protein 70–100 g per day." },
  { FR: "Calcium et DHA : saumon, sardines et yaourt pasteurisé.", EN: "Calcium and DHA: salmon, sardines, and pasteurized yogurt." },
  { FR: "8–10 verres d'eau par jour + fibres (pruneaux, avoine, chia) contre la constipation liée à la progestérone.", EN: "8–10 glasses of water daily + fiber (prunes, oats, chia) to counter progesterone constipation." },
  { FR: "Petites collations toutes les 2–3 heures pour les nausées.", EN: "Small snacks every 2–3 hours for nausea." },
];

export const STRICTLY_AVOID: DashboardText[] = [
  { FR: "Alcool et boissons énergisantes.", EN: "Alcohol and energy drinks." },
  { FR: "Plus de 200 mg de caféine par jour (maximum un café de 12 oz / 355 mL).", EN: "More than 200 mg caffeine daily (maximum one 12-oz coffee)." },
  { FR: "Poisson cru/sushi et poissons riches en mercure : requin, espadon, maquereau royal, tile et thon obèse.", EN: "Raw fish/sushi and high-mercury fish: shark, swordfish, king mackerel, tilefish, and bigeye tuna." },
  { FR: "Œufs coulants, viandes saignantes, charcuterie non réchauffée et graines germées crues.", EN: "Runny eggs, rare meats, unheated deli meats, and raw sprouts." },
  { FR: "Produits laitiers non pasteurisés et fromages à pâte molle non pasteurisés.", EN: "Unpasteurized dairy and unpasteurized soft cheeses." },
  { FR: "Jacuzzis, saunas et bouillottes/coussins chauffants sur le ventre.", EN: "Hot tubs, saunas, and heating pads on the belly." },
  { FR: "Litère des chats.", EN: "Cat litter boxes." },
  { FR: "Médicaments non validés : ibuprofène/Advil, naproxène, aspirine, Pepto-Bismol et rétinol.", EN: "Unapproved medicines: ibuprofen/Advil, naproxen, aspirin, Pepto-Bismol, and retinol." },
];
