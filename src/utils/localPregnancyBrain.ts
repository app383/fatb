import { tr } from "@/lib/i18n";
// Offline, rule-based pregnancy & IVF assistant. No network, no AI model.
import { getFetalWeek } from "@/data/fetalDevelopmentWeeks";

export interface BrainContext {
  week: number;
  momName: string;
  dadName: string;
  nextStep?: { title: string; when: string; doctor?: string; location?: string } | null;
  contacts: { name: string; type: string; phone: string; clinic: string }[];
  notesCount: number;
}

export type Intent = "week" | "appointment" | "symptoms" | "ivf" | "bag" | "doctor" | "nutrition" | "unknown";

export interface BrainAnswer {
  intent: Intent;
  title: string;
  text: string;
}

const KEYWORDS: [Intent, string[]][] = [
  ["bag", ["valise", "sac", "maternite", "maternité", "bag", "hospital", "prepar", "layette", "checklist"]],
  ["ivf", ["fiv", "ivf", "progest", "oestro", "estro", "hcg", "beta", "bêta", "transfert", "transfer", "embryon", "clinique"]],
  ["doctor", ["question", "médecin", "medecin", "doctor", "sage-femme", "midwife", "gyné", "gyne", "demander"]],
  ["appointment", ["rdv", "rendez", "appointment", "prochain", "next", "écho", "echo", "visite", "consultation"]],
  ["nutrition", ["mang", "nourri", "aliment", "food", "eat", "boire", "eau", "water", "hydrat", "fromage", "poisson", "fish", "café", "cafe", "nutrition", "régime"]],
  ["symptoms", ["symptôme", "symptome", "symptom", "nausée", "nausee", "nausea", "fatigue", "tired", "dos", "back", "douleur", "pain", "contraction", "sommeil", "sleep", "saign", "bleed", "mal"]],
  ["week", ["semaine", "week", "bébé", "bebe", "baby", "taille", "size", "poids", "weight", "cœur", "coeur", "heart", "développement", "grandit"]],
];

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

export function detectIntent(question: string): Intent {
  const q = norm(question);
  let best: Intent = "unknown";
  let bestScore = 0;
  for (const [intent, words] of KEYWORDS) {
    const score = words.filter((w) => q.includes(norm(w))).length;
    if (score > bestScore) { best = intent; bestScore = score; }
  }
  return best;
}

export function trimesterOf(week: number): 1 | 2 | 3 {
  return week <= 13 ? 1 : week <= 27 ? 2 : 3;
}

function careContact(ctx: BrainContext): string {
  const c = ctx.contacts.find((x) => /mater|gyn|obst|sage/i.test(`${x.type} ${x.name} ${x.clinic}`)) ?? ctx.contacts[0];
  return c ? `${c.name}${c.clinic ? ` (${c.clinic})` : ""}${c.phone ? tr(` au ${c.phone}`) : ""}` : tr("votre gynécologue ou la maternité (ajoutez-les dans le carnet de contacts)");
}

export function greeting(ctx: BrainContext): string {
  const w = getFetalWeek(ctx.week);
  const next = ctx.nextStep ? tr(`Prochaine étape : ${ctx.nextStep.title} (${ctx.nextStep.when}).`) : tr("Aucun rendez-vous à venir n'est enregistré.");
  return tr(`Bonjour ${ctx.momName} ! Vous êtes en semaine ${ctx.week} : bébé est grand comme ${w.sizeComparison}. ${next}`);
}

export function answer(question: string, ctx: BrainContext, forced?: Intent): BrainAnswer {
  const intent = forced ?? detectIntent(question);
  const w = getFetalWeek(ctx.week);
  const t = trimesterOf(ctx.week);
  const call = careContact(ctx);
  switch (intent) {
    case "week": {
      const facts = [
        tr(`Taille : ${w.sizeComparison}`),
        w.lengthCm ? tr(`Longueur : environ ${w.lengthCm} cm`) : null,
        w.weightG ? tr(`Poids : environ ${w.weightG} g`) : null,
        w.heartRateBpm ? tr(`Cœur : environ ${w.heartRateBpm} battements/min`) : null,
      ].filter(Boolean).map((f) => `• ${f}`).join("\n");
      return { intent, title: tr(`Bébé en semaine ${ctx.week}`), text: `${facts}\n\n${tr(w.audioScriptFr)}` };
    }
    case "appointment": {
      if (!ctx.nextStep) return { intent, title: "Prochain rendez-vous", text: tr("Aucun rendez-vous à venir n'est enregistré. Ajoutez-le dans l'Agenda pour que je vous aide à le préparer.\n\n") + doctorQuestions(ctx.week) };
      const s = ctx.nextStep;
      return { intent, title: tr(`Préparer : ${s.title}`), text: tr(`Quand : ${s.when}${s.doctor ? `\nAvec : ${s.doctor}` : ""}${s.location ? `\nOù : ${s.location}` : ""}\n\nÀ emporter : carte vitale, carnet de grossesse, derniers résultats d'analyses, liste de vos traitements.\n\n${doctorQuestions(ctx.week)}`) };
    }
    case "doctor":
      return { intent, title: tr("Questions pour le médecin"), text: doctorQuestions(ctx.week) };
    case "symptoms": {
      const tips = t === 1
        ? tr("• Nausées : petits repas fréquents, gingembre, biscuits secs au réveil.\n• Fatigue : siestes courtes, couchez-vous tôt.\n• Seins sensibles : soutien-gorge confortable sans armatures.")
        : t === 2
          ? tr("• Dos et ligaments : marche, natation douce, coussin entre les genoux pour dormir.\n• Mouvements de bébé : premiers « papillons » entre 16 et 22 semaines.\n• Jambes lourdes : surélevez-les, hydratez-vous.")
          : tr("• Contractions : notez-les dans « Coups & contractions ».\n• Sommeil : sur le côté gauche, coussin de grossesse.\n• Repos : levez le pied, préparez la valise.");
      return { intent, title: tr(`Bien-être – trimestre ${t}`), text: tr(`${tips}\n\n⚠️ Appelez sans attendre ${call} en cas de : saignements, douleur forte ou persistante, fièvre > 38 °C, perte de liquide, maux de tête violents avec troubles de la vue, ou si bébé bouge moins.`) };
    }
    case "ivf":
      return { intent, title: "Parcours FIV & suivi", text: tr("• Progestérone et œstrogènes : prenez-les à heure fixe, ne les arrêtez jamais sans l'avis de la clinique (souvent jusqu'à 10–12 SA).\n• Bêta-hCG : prise de sang ~9–12 jours après transfert ; le taux doit environ doubler en 48 h.\n• Échographie de viabilité : vers 6–7 SA pour voir le sac et le cœur.\n• Passage vers la maternité : en général entre 8 et 12 SA, la clinique FIV transmet le dossier au gynécologue/sage-femme.\n• Une fois sur deux, l'anxiété est forte : c'est normal, parlez-en à ") + ctx.dadName + tr(" et à l'équipe.") };
    case "bag":
      return { intent, title: tr("Valise maternité"), text: tr(`Pour ${ctx.momName} :\n• Dossier médical, carte vitale, pièce d'identité\n• 2–3 chemises de nuit, peignoir, chaussons\n• Soutiens-gorge d'allaitement, coussinets, culottes jetables\n• Trousse de toilette, brumisateur, chargeur\n\nPour bébé :\n• 6 bodies, 6 pyjamas, bonnets, chaussettes\n• Gigoteuse, couverture, langes\n• Siège auto pour la sortie\n\nPour ${ctx.dadName} :\n• Vêtements de rechange, en-cas, eau\n• Monnaie / carte pour le parking\n• Liste des numéros à prévenir`) };
    case "nutrition":
      return { intent, title: "Nutrition & hydratation", text: tr("• Buvez 1,5 à 2 L d'eau par jour.\n• Évitez : fromages au lait cru, viande/poisson crus ou peu cuits, charcuterie, alcool.\n• Lavez bien fruits, légumes et herbes.\n• Limitez la caféine (≤ 2 tasses/jour) et les poissons gros prédateurs (espadon, thon rouge).\n• Privilégiez : fer (lentilles, viande bien cuite), calcium, fibres, acide folique.\n• Toxoplasmose non immunisée : prudence avec les chats et la terre.") };
    default:
      return { intent: "unknown", title: tr("Je peux vous aider"), text: tr("Je n'ai pas bien compris. Essayez par exemple : « bébé cette semaine », « mon prochain rendez-vous », « nausées », « progestérone », « valise maternité » ou « que manger ». Pour toute inquiétude médicale, contactez ") + call + "." };
  }
}

function doctorQuestions(week: number): string {
  const t = trimesterOf(week);
  const base = t === 1
    ? [tr("Jusqu'à quand continuer la progestérone ?"), tr("Quand a lieu la première échographie ?"), tr("Quelles analyses faut-il faire ?")]
    : t === 2
      ? [tr("Les résultats de l'échographie morphologique sont-ils normaux ?"), tr("Faut-il faire le test du diabète de grossesse ?"), tr("Quels exercices sont conseillés ?")]
      : [tr("Quels signes doivent nous faire partir à la maternité ?"), tr("Comment se présente bébé ?"), tr("Que prévoir pour la péridurale et le projet de naissance ?")];
  return tr("Questions à poser :\n") + [...base, tr("Ce symptôme est-il normal pour mon terme ?")].map((q) => `• ${q}`).join("\n");
}
