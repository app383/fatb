// Complete entries supplied by the user; incomplete sections are intentionally excluded.
export interface CarePlanItem {
  id: string;
  title: { EN: string; FR: string };
  detail: { EN: string; FR: string };
  checked: boolean;
}
export interface CarePlanCategory {
  id: string;
  name: { EN: string; FR: string };
  items: CarePlanItem[];
}
export const carePlanKey = (id: string) => `care-plan:${id}`;
/** Preserve unrelated baby milestones when changing one care-plan task. */
export function toggleCarePlanTask(completed: string[], id: string): string[] {
  const key = carePlanKey(id);
  return completed.includes(key) ? completed.filter(value => value !== key) : [...completed, key];
}
export const CARE_PLAN: CarePlanCategory[] = [
  {
    id: "rma-progyny",
    name: {
      EN: "RMA & Progyny Post-Confirmation (Weeks 4–10)",
      FR: "Suivi RMA & Progyny Post-Confirmation (Semaines 4–10)",
    },
    items: [
      {
        id: "beta-2",
        title: {
          EN: "Dec 1 (4w 4d): Beta-hCG Blood Test #2 at RMA East Side",
          FR: "1 déc. (4 SA + 4j) : Prise de sang Bêta-hCG #2 à RMA East Side",
        },
        detail: {
          EN: "48-hour hCG doubling & estradiol/progesterone hormone check (covered by Progyny).",
          FR: "Vérification du doublement de la hCG à 48h et des taux hormonaux (couvert par Progyny).",
        },
        checked: false,
      },
      {
        id: "us-1",
        title: {
          EN: "Weeks 5–6 (Dec 4–17): RMA Early Ultrasound #1",
          FR: "Semaines 5–6 (4–17 déc.) : Échographie précoce #1 chez RMA",
        },
        detail: {
          EN: "Transvaginal scan to confirm gestational sac placement inside the uterus.",
          FR: "Échographie endovaginale pour confirmer la bonne implantation du sac gestationnel.",
        },
        checked: false,
      },
      {
        id: "progyny-storage",
        title: {
          EN: "Weeks 5–6: Call Progyny PCA (866-960-3601) for Embryo Cryostorage",
          FR: "Semaines 5–6 : Appeler Progyny PCA (866-960-3601) pour la cryoconservation",
        },
        detail: {
          EN: "Confirm cryostorage coverage for remaining vitrified blastocysts.",
          FR: "Confirmer la prise en charge de la conservation des blastocystes vitrifiés restants.",
        },
        checked: false,
      },
      {
        id: "us-2",
        title: {
          EN: "Weeks 7–8 (Dec 18–31): RMA Viability Ultrasound #2",
          FR: "Semaines 7–8 (18–31 déc.) : Échographie de vitalité #2 chez RMA",
        },
        detail: {
          EN: "Confirm fetal heartbeat and August 6, 2027 estimated due date.",
          FR: "Confirmer le rythme cardiaque fœtal et la date prévue d'accouchement (6 août 2027).",
        },
        checked: false,
      },
      {
        id: "weaning",
        title: {
          EN: "Weeks 8–10 (Dec 25 – Jan 14): Hormone Weaning & RMA Graduation",
          FR: "Semaines 8–10 (25 déc. – 14 janv.) : Sevrage hormonal & Sortie RMA",
        },
        detail: {
          EN: "Follow Dr. Brauer's exact tapering schedule for Estrace & Progesterone IM.",
          FR: "Suivre le protocole de diminution d'Estrace et de Progestérone IM du Dr Brauer.",
        },
        checked: false,
      },
    ],
  },
  {
    id: "32bj-setup",
    name: {
      EN: "32BJ Maternity Program & OB/GYN Setup",
      FR: "Programme Maternité 32BJ & Choix du Gynécologue (OB/GYN)",
    },
    items: [
      {
        id: "healthy-beginnings",
        title: {
          EN: "Step 1 (Weeks 5–6): Enroll in 32BJ Healthy Beginnings via WebTPA (866-266-8122)",
          FR: "Étape 1 (Semaines 5–6) : Inscription à 32BJ Healthy Beginnings via WebTPA (866-266-8122)",
        },
        detail: {
          EN: "Mandatory first step before registering for the 32BJ Maternity Program ($0 hospital copay).",
          FR: "Première étape obligatoire avant l'inscription au programme maternité 32BJ (0 $ de reste à charge hôpital).",
        },
        checked: false,
      },
      {
        id: "book-ob",
        title: {
          EN: "Step 2 (Weeks 7–8): Book Weeks 9–10 prenatal intake with an OB/GYN or midwife at NYC Health + Hospitals/Elmhurst (79-01 Broadway, Queens; H+H 32BJ line: 929-296-4249 or Women's Health: 718-334-3150)",
          FR: "Étape 2 (Semaines 7–8) : Réserver la consultation prénatale des semaines 9–10 avec un OB/GYN ou une sage-femme à NYC Health + Hospitals/Elmhurst (79-01 Broadway, Queens ; ligne H+H 32BJ : 929-296-4249 ou Santé des femmes : 718-334-3150)",
        },
        detail: {
          EN: "NYC Health + Hospitals/Elmhurst is our chosen 32BJ Maternity Program hospital.",
          FR: "NYC Health + Hospitals/Elmhurst est notre hôpital choisi du programme maternité 32BJ.",
        },
        checked: false,
      },
      {
        id: "register-32bj",
        title: {
          EN: "Step 3 (Weeks 8–10): Call 32BJ Health Services (866-230-3225) before Week 32 to register NYC Health + Hospitals/Elmhurst and our OB/GYN/midwife name",
          FR: "Étape 3 (Semaines 8–10) : Appeler 32BJ Health Services (866-230-3225) avant la semaine 32 pour enregistrer NYC Health + Hospitals/Elmhurst et le nom de notre OB/GYN/sage-femme",
        },
        detail: {
          EN: "Unlocks $0 hospital delivery copay, $40 first prenatal visit / $0 follow-ups, free baby gear, and 2 breast pumps via Edgepark.",
          FR: "Donne droit à 0 $ de frais d'accouchement à l'hôpital, 40 $ pour la première visite prénatale / 0 $ pour les suivantes, un équipement bébé gratuit et 2 tire-laits via Edgepark.",
        },
        checked: false,
      },
    ],
  },
  {
    id: "trimester-32bj",
    name: {
      EN: "Trimester 2 & 3 Milestones & 32BJ Perks",
      FR: "Étapes des 2e & 3e Trimestres & Avantages 32BJ",
    },
    items: [
      {
        id: "nt-ob-intake",
        title: {
          EN: "Weeks 11–13 (Jan 15 – Feb 4): T1 Nuchal Translucency (NT) Scan & OB Intake (ask if NIPT needed given PGT-A euploid)",
          FR: "Semaines 11–13 (15 janv. – 4 févr.) : Échographie T1 & consultation OB (demander si DPNI nécessaire avec embryon euploïde PGT-A)",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
      {
        id: "anatomy-t2",
        title: {
          EN: "Week 22 (Apr 2, 2027): Second-Trimester Anatomy Ultrasound (T2)",
          FR: "Semaine 22 (2 avril 2027) : Échographie morphologique T2",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
      {
        id: "diabetes-screening",
        title: {
          EN: "Weeks 24–28 (Apr 16 – May 20): Gestational Diabetes Screening (HGPO)",
          FR: "Semaines 24–28 (16 avril – 20 mai) : Test de diabète gestationnel (HGPO)",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
      {
        id: "32bj-cutoff",
        title: {
          EN: "Before Week 32 (Jun 11): Final 32BJ Cutoff (866-230-3225), order 2 free breast pumps via Edgepark, claim free car seat/Pack 'n Play/carrier/monitor",
          FR: "Avant Semaine 32 (11 juin) : Date limite 32BJ (866-230-3225), 2 tire-laits gratuits Edgepark & cadeau bébé",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
      {
        id: "hospital-pfl",
        title: {
          EN: "Week 36 (Jul 9): Complete NYC Health + Hospitals/Elmhurst pre-registration, anesthesia consult, and partner's 30-day NYS Paid Family Leave (PFL) notice",
          FR: "Semaine 36 (9 juil.) : Finaliser la pré-admission à NYC Health + Hospitals/Elmhurst, la consultation d'anesthésie et le préavis de 30 jours pour le congé NYS PFL",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
      {
        id: "newborn-enrollment",
        title: {
          EN: "Within 30 Days of Birth (Aug 2027): Add newborn to 32BJ Health Fund (EDD Aug 6, 2027)",
          FR: "Sous 30 jours après naissance (août 2027) : Ajouter bébé au plan 32BJ (DPA 6 août 2027)",
        },
        detail: { EN: "", FR: "" }, checked: false,
      },
    ],
  },
];
