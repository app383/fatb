export interface JournalCareGuide {
  id: string;
  title: { EN: string; FR: string };
  lines: { EN: string; FR: string }[];
}

// Personal reference supplied by the user, not a prescribing engine.
export const JOURNAL_CARE_GUIDES: JournalCareGuide[] = [
  {
    id: "ivf-profile",
    title: { EN: "App Profile Settings", FR: "Paramètres FIV" },
    lines: [
      { EN: "IVF Transfer Date: Nov 18, 2026 (Day-5 Euploid Blastocyst)", FR: "Date du transfert FIV : 18 novembre 2026 (blastocyste euploïde de J5)" },
      { EN: "EDD: Aug 6, 2027", FR: "Date prévue d'accouchement : 6 août 2027" },
      { EN: "Equivalent LMP: Oct 30, 2026", FR: "Date des dernières règles équivalente : 30 octobre 2026" },
    ],
  },
  {
    id: "daily-medications",
    title: { EN: "Daily Medications (Until Weeks 8–10 Weaning)", FR: "Traitements Quotidiens (jusqu'au sevrage des semaines 8–10)" },
    lines: [
      { EN: "8:00 AM: Estrace 2 mg (1 tab) + Prenatal Vitamin (400+ mcg folic acid)", FR: "8 h : Estrace 2 mg (1 comprimé) + vitamine prénatale (400 µg ou plus d'acide folique)" },
      { EN: "8:00 PM: Estrace 2 mg (1 tab)", FR: "20 h : Estrace 2 mg (1 comprimé)" },
      { EN: "Nightly (Fixed Time): Progesterone in Oil (PIO) 1 mL (50 mg) IM (alternate Left/Right glute). Never stop/change doses until Dr. Brauer gives weaning dates.", FR: "Chaque soir (à heure fixe) : Progestérone dans l'huile (PIO) 1 mL (50 mg) en IM (alterner fesse gauche/droite). Ne jamais arrêter ni modifier les doses avant les dates de sevrage données par le Dr Brauer." },
    ],
  },
  {
    id: "nutrition-hydration",
    title: { EN: "Nutrition & Hydration", FR: "Guide Nutrition & Hydratation" },
    lines: [
      { EN: "Folate (400–600 mcg): Prenatal, spinach, kale, lentils, beans, avocado.", FR: "Folates (400–600 µg) : vitamine prénatale, épinards, chou kale, lentilles, haricots, avocat." },
      { EN: "Iron (27 mg) + Vit C: Lean beef, poultry, lentils, spinach + citrus, berries, bell peppers.", FR: "Fer (27 mg) + vitamine C : bœuf maigre, volaille, lentilles, épinards + agrumes, fruits rouges, poivrons." },
      { EN: "Protein (70–100 g/day) & DHA: Cooked eggs, pasteurized Greek yogurt, poultry, almonds, salmon, sardines.", FR: "Protéines (70–100 g/jour) & DHA : œufs cuits, yaourt grec pasteurisé, volaille, amandes, saumon, sardines." },
      { EN: "Digestion & Nausea: 8–10 glasses water/day + prunes, oats, chia (counters progesterone constipation); small snacks every 2–3h (crackers, ginger tea, lemon water).", FR: "Digestion & nausées : 8–10 verres d'eau/jour + pruneaux, avoine, chia (contre la constipation liée à la progestérone) ; petites collations toutes les 2–3 h (biscuits secs, tisane au gingembre, eau citronnée)." },
    ],
  },
  {
    id: "doctor-questions",
    title: { EN: "Questions for Dr. Brauer & OB/GYN", FR: "Questions pour le Dr Brauer & l'OB/GYN" },
    lines: [
      { EN: "Dr. Brauer (RMA): How do we ensure a smooth RMA-to-Elmhurst medical record transfer?", FR: "Dr Brauer (RMA) : comment assurer un transfert fluide du dossier médical de RMA vers Elmhurst ?" },
      { EN: "Elmhurst OB/midwife: How does the labor & delivery rotation work?", FR: "OB/sage-femme d'Elmhurst : comment fonctionne la rotation de l'équipe en salle de naissance ?" },
      { EN: "Elmhurst OB/midwife: Is doula support available?", FR: "OB/sage-femme d'Elmhurst : un accompagnement par une doula est-il possible ?" },
      { EN: "Elmhurst: Safe Sleep / Infant CPR classes — 718-334-2995", FR: "Elmhurst : cours Sommeil sûr / RCP du nourrisson — 718-334-2995" },
    ],
  },
  {
    id: "key-contacts",
    title: { EN: "Key Contacts", FR: "Contacts Clés" },
    lines: [
      { EN: "NYC Health + Hospitals/Elmhurst (32BJ Maternity Hospital): 79-01 Broadway, Elmhurst, NY 11373", FR: "NYC Health + Hospitals/Elmhurst (hôpital maternité 32BJ) : 79-01 Broadway, Elmhurst, NY 11373" },
      { EN: "H+H 32BJ Dedicated Call Center: 929-296-4249", FR: "Centre d'appels dédié H+H 32BJ : 929-296-4249" },
      { EN: "Elmhurst Women's Health / OB Appointments: 718-334-3150 (or 1-844-NYC-4NYC)", FR: "Santé des femmes Elmhurst / rendez-vous OB : 718-334-3150 (ou 1-844-NYC-4NYC)" },
      { EN: "RMA NY East Side: 635 Madison Ave (Dr. Anate Brauer)", FR: "RMA NY East Side : 635 Madison Ave (Dr Anate Brauer)" },
      { EN: "Progyny PCA: 866-960-3601", FR: "Progyny PCA : 866-960-3601" },
      { EN: "32BJ Healthy Beginnings / WebTPA: 866-266-8122", FR: "32BJ Healthy Beginnings / WebTPA : 866-266-8122" },
      { EN: "32BJ Health Services: 866-230-3225", FR: "32BJ Health Services : 866-230-3225" },
    ],
  },
];
