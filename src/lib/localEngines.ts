import { jsPDF } from 'jspdf';
import type {
  Appointment,
  ChecklistItem,
  DailyLogEntry,
  ExpenseItem,
  HouseholdProfile,
  Language,
  MedicalContact,
  NoteItem,
  RouteId,
  SharedMedication,
  WalletCard,
} from '../types/app';
import { ALL_WEEKS_GUIDE } from './pregnancy';
import { formatCurrency, formatDateLocalized } from './i18n';

// ---------------------------------------------------------------------------
// 1. Accent-insensitive, Levenshtein Typo-Tolerant Smart Fuzzy Search
// ---------------------------------------------------------------------------

export function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;
  const prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  const curr = new Array<number>(b.length + 1);
  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }
  return prev[b.length];
}

export function fuzzyScore(query: string, target: string): number {
  const q = normalizeSearchText(query);
  const t = normalizeSearchText(target);
  if (!q || !t) return 0;
  if (t === q) return 100;
  if (t.includes(q)) return 85;

  const qTokens = q.split(/\s+/).filter(Boolean);
  const tTokens = t.split(/[\s,.;:/\-()]+/).filter(Boolean);
  let matched = 0;

  for (const qt of qTokens) {
    let best = 0;
    const maxDist = qt.length >= 6 ? 2 : qt.length >= 3 ? 1 : 0;
    for (const tt of tTokens) {
      if (tt.startsWith(qt)) {
        best = Math.max(best, 80);
      } else if (maxDist > 0 && Math.abs(tt.length - qt.length) <= maxDist) {
        const dist = levenshtein(qt, tt);
        if (dist <= maxDist) {
          best = Math.max(best, 65 - dist * 15);
        }
      }
    }
    if (best > 0) matched += best;
  }

  return matched > 0 ? Math.round(matched / qTokens.length) : 0;
}

export interface SearchHit {
  id: string;
  kindFr: string;
  kindEn: string;
  title: string;
  subtitle: string;
  route: RouteId;
  weekNumber?: number;
  score: number;
}

export function runSmartLocalSearch(params: {
  query: string;
  lang: Language;
  notes: NoteItem[];
  contacts: MedicalContact[];
  appointments: Appointment[];
  checklist: ChecklistItem[];
  walletCards: WalletCard[];
  medications: SharedMedication[];
}): SearchHit[] {
  const { query, lang, notes, contacts, appointments, checklist, walletCards, medications } = params;
  if (query.trim().length < 2) return [];

  const hits: SearchHit[] = [];

  for (const note of notes) {
    const score = fuzzyScore(query, `${note.title} ${note.content}`);
    if (score >= 45) {
      hits.push({
        id: `note-${note.id}`,
        kindFr: 'Note',
        kindEn: 'Note',
        title: note.title,
        subtitle: note.content.slice(0, 72),
        route: 'notebook',
        score,
      });
    }
  }

  for (const c of contacts) {
    const score = fuzzyScore(query, `${c.name} ${c.organization} ${c.roleFr} ${c.roleEn} ${c.phone}`);
    if (score >= 45) {
      hits.push({
        id: `contact-${c.id}`,
        kindFr: 'Contact',
        kindEn: 'Contact',
        title: c.name,
        subtitle: `${c.organization} · ${c.phone}`,
        route: 'pregnant',
        score,
      });
    }
  }

  for (const appt of appointments) {
    const score = fuzzyScore(query, `${appt.titleFr} ${appt.titleEn} ${appt.provider} ${appt.location}`);
    if (score >= 45) {
      hits.push({
        id: `appt-${appt.id}`,
        kindFr: 'Rendez-vous',
        kindEn: 'Appointment',
        title: lang === 'fr' ? appt.titleFr : appt.titleEn,
        subtitle: `${appt.provider} · ${appt.location}`,
        route: 'today',
        score,
      });
    }
  }

  for (const item of checklist) {
    const score = fuzzyScore(query, `${item.titleFr} ${item.titleEn} ${item.noteFr ?? ''} ${item.noteEn ?? ''}`);
    if (score >= 45) {
      hits.push({
        id: `check-${item.id}`,
        kindFr: 'Plan',
        kindEn: 'Plan',
        title: lang === 'fr' ? item.titleFr : item.titleEn,
        subtitle: (lang === 'fr' ? item.noteFr : item.noteEn) || item.category,
        route: 'checklist',
        score,
      });
    }
  }

  // Strictly exclude ID cards from search results to preserve PIN-only ID privacy
  for (const card of walletCards) {
    if (card.type === 'id') continue;
    const score = fuzzyScore(query, `${card.label} ${card.issuer} ${card.holderName}`);
    if (score >= 45) {
      hits.push({
        id: `wallet-${card.id}`,
        kindFr: 'Portefeuille',
        kindEn: 'Wallet',
        title: card.label,
        subtitle: `${card.issuer} · ${card.holderName}`,
        route: 'wallet',
        score,
      });
    }
  }

  for (const med of medications) {
    const score = fuzzyScore(query, `${med.name} ${med.dosage} ${med.scheduleFr} ${med.scheduleEn}`);
    if (score >= 45) {
      hits.push({
        id: `med-${med.id}`,
        kindFr: 'Médicament',
        kindEn: 'Medication',
        title: `${med.name} (${med.dosage})`,
        subtitle: lang === 'fr' ? med.scheduleFr : med.scheduleEn,
        route: 'pregnant',
        score,
      });
    }
  }

  for (const wk of ALL_WEEKS_GUIDE) {
    const score = fuzzyScore(
      query,
      `s${wk.week} w${wk.week} semaine ${wk.week} week ${wk.week} ${wk.sizeFr} ${wk.sizeEn} ${wk.titleFr} ${wk.titleEn}`,
    );
    if (score >= 55) {
      hits.push({
        id: `week-${wk.week}`,
        kindFr: `Semaine S${wk.week}`,
        kindEn: `Week W${wk.week}`,
        title: lang === 'fr' ? wk.titleFr : wk.titleEn,
        subtitle: lang === 'fr' ? `Taille : ${wk.sizeFr} (${wk.lengthCm})` : `Size: ${wk.sizeEn} (${wk.lengthCm})`,
        route: 'week',
        weekNumber: wk.week,
        score,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 10);
}

// ---------------------------------------------------------------------------
// 2. Offline Local Rule-Based Assistant (Zero External AI)
// ---------------------------------------------------------------------------

interface AssistantRule {
  keywords: string[];
  answerFr: string;
  answerEn: string;
}

const ASSISTANT_RULES: AssistantRule[] = [
  {
    keywords: ['pio', 'progesterone', 'estrace', 'injection', 'piqure', 'rma', 'ivf', 'fiv'],
    answerFr:
      'Protocole RMA NY (Estrace & PIO) : prenez Estrace 2 mg trois fois par jour à heures régulières et Progesterone in Oil (50 mg / 1 ml) le soir. Pour réduire l’inconfort du PIO : réchauffez la seringue dans les mains 2 min, massez doucement après injection et alternez les côtés. Ne modifiez jamais les doses sans validation du Dr. Brauer.',
    answerEn:
      'RMA NY protocol (Estrace & PIO): take Estrace 2 mg three times daily on a steady schedule and Progesterone in Oil (50 mg / 1 ml) each evening. To ease PIO soreness: warm the syringe in your hands for 2 minutes, massage gently afterward, and alternate injection sides. Never adjust doses without Dr. Brauer’s clearance.',
  },
  {
    keywords: ['nausee', 'nausea', 'vomir', 'vomit', 'matin', 'morning', 'estomac', 'gingembre'],
    answerFr:
      'Nausées de grossesse : privilégiez 5 à 6 petits repas secs (crackers, amandes, banane), du gingembre doux ou de la vitamine B6 (après avis médical), et buvez par petites gorgées fraîches entre les repas. Consultez rapidement si vous ne parvenez plus à garder les liquides pendant 24 h.',
    answerEn:
      'Pregnancy nausea: try 5–6 small, bland snacks (crackers, almonds, banana), mild ginger tea or Vitamin B6 (with OB approval), and sip cold water between meals rather than all at once. Contact your care team promptly if you cannot keep fluids down for 24 hours.',
  },
  {
    keywords: ['contraction', '5-1-1', '511', 'travail', 'labor', 'accouchement', 'eaux', 'water'],
    answerFr:
      'Règle 5-1-1 du travail actif : contractions régulières toutes les 5 minutes, durant au moins 1 minute chacune, pendant au moins 1 heure. Rendez-vous immédiatement à NYC Health + Hospitals / Elmhurst en cas de perte des eaux, saignements abondants, fièvre ou diminution nette des mouvements de bébé.',
    answerEn:
      '5-1-1 active labor guide: contractions coming every 5 minutes, lasting 1 full minute each, for at least 1 hour. Head straight to NYC Health + Hospitals / Elmhurst for broken waters, heavy bleeding, fever, or noticeably reduced baby movement.',
  },
  {
    keywords: ['valise', 'bag', 'hopital', 'hospital', 'elmhurst', '32bj', 'mater'],
    answerFr:
      'Valise maternité Elmhurst / 32BJ : prévoyez pièces d’identité + carte d’assurance 32BJ (accessibles dans le Portefeuille), dossier prénatal, chemise confortable, chaussettes chaudes, chargeur long, 3 bodies + pyjamas naissance, couverture légère et siège auto installé avant la sortie.',
    answerEn:
      'Elmhurst / 32BJ Hospital Bag: pack photo IDs + 32BJ insurance card (stored in your Health Wallet), prenatal summary PDF, comfortable robe, warm socks, long phone charger, 3 newborn onesies & sleepers, swaddle blanket, and a properly installed infant car seat for discharge.',
  },
  {
    keywords: ['medicament', 'med', 'tylenol', 'ibuprofen', 'advil', 'doliprane', 'paracetamol', 'safe'],
    answerFr:
      'Sécurité médicaments : l’acétaminophène (Tylenol / Doliprane) est généralement privilégié en première intention sur avis médical. Les AINS (ibuprofène / Advil / naproxène) sont à éviter pendant la grossesse. Ouvrez le Guide Sécurité Médicaments dans le menu pour la liste détaillée complète.',
    answerEn:
      'Medication safety: acetaminophen (Tylenol) is generally first-line when cleared by your OB. NSAIDs (ibuprofen, Advil, naproxen) should be avoided during pregnancy. Open the Medication Safety Guide from the menu for the complete offline tier reference.',
  },
  {
    keywords: ['manger', 'aliment', 'food', 'sushi', 'fromage', 'cheese', 'cafe', 'caffeine', 'poisson', 'fish'],
    answerFr:
      'Nutrition grossesse : limitez la caféine à 200 mg/jour max, évitez poissons crus, viandes saignantes, fromages au lait cru non pasteurisé et poissons riches en mercure (espadon, thon rouge). Favorisez fer, folate, calcium, oméga-3 (saumon bien cuit) et 2 à 2,5 L d’eau par jour.',
    answerEn:
      'Pregnancy nutrition: keep caffeine under 200 mg/day, avoid raw fish, undercooked meats, unpasteurized soft cheeses, and high-mercury fish (swordfish, king mackerel). Prioritize folate, iron, calcium, cooked low-mercury salmon, and 2–2.5 L of water daily.',
  },
  {
    keywords: ['coup', 'kick', 'bouge', 'movement', 'mouvement', 'bebe', 'baby'],
    answerFr:
      'Comptage des mouvements (dès S28) : installez-vous au calme après un repas et utilisez le Compteur de Coups. Objectif : 10 mouvements distincts en moins de 2 heures. Si bébé bouge nettement moins que d’habitude, appelez immédiatement votre médecin ou la maternité.',
    answerEn:
      'Kick counts (from W28): rest on your left side after a meal and use the Kick Counter. Goal: 10 distinct movements within 2 hours. If movement feels noticeably lower than usual, call your OB or maternity triage right away.',
  },
  {
    keywords: ['nouveau', 'newborn', 'biberon', 'allait', 'feed', 'couche', 'diaper', 'sommeil', 'sleep'],
    answerFr:
      'Soins nouveau-né : un nouveau-né tète ou prend un biberon 8 à 12 fois par 24 h, mouille au moins 6 couches par jour dès le jour 5, et doit toujours dormir sur le dos, sur un matelas ferme sans oreiller ni couverture lâche. Utilisez le Suivi Nouveau-Né dans le menu.',
    answerEn:
      'Newborn basics: newborns feed 8–12 times per 24 hours, produce at least 6 wet diapers daily by day 5, and should always sleep flat on their back on a firm surface without loose blankets. Use the Newborn Tracker in the menu to log feeds and diapers.',
  },
];

export function askOfflineAssistant(question: string, lang: Language): string {
  const norm = normalizeSearchText(question);
  let bestRule: AssistantRule | null = null;
  let bestHits = 0;

  for (const rule of ASSISTANT_RULES) {
    let hits = 0;
    for (const kw of rule.keywords) {
      if (norm.includes(kw)) hits += 2;
      else if (fuzzyScore(kw, norm) >= 65) hits += 1;
    }
    if (hits > bestHits) {
      bestHits = hits;
      bestRule = rule;
    }
  }

  if (bestRule) {
    return lang === 'fr' ? bestRule.answerFr : bestRule.answerEn;
  }

  return lang === 'fr'
    ? 'Réponse locale hors-ligne : je peux vous aider sur le protocole RMA (Estrace/PIO), les nausées, les médicaments autorisés, l’alimentation, la valise maternité Elmhurst/32BJ, les mouvements de bébé, la règle 5-1-1 ou le suivi nouveau-né. Pour tout symptôme inquiétant (fièvre, douleur vive, saignement, tension élevée), contactez directement Dr. Brauer ou la maternité.'
    : 'Offline local guide: I can help with your RMA protocol (Estrace/PIO), nausea, medication safety, pregnancy nutrition, Elmhurst/32BJ hospital bag, kick counts, 5-1-1 labor signs, or newborn care. For urgent symptoms (fever, severe pain, bleeding, or high blood pressure), contact Dr. Brauer or maternity triage directly.';
}

// ---------------------------------------------------------------------------
// 3. On-Device Card & Receipt Regex Parsers (Zero External AI)
// ---------------------------------------------------------------------------

export interface ParsedCardFields {
  label?: string;
  holderName?: string;
  number?: string;
  groupNumber?: string;
  issuer?: string;
  expiryDate?: string;
}

export function parseCardTextLocally(rawText: string): ParsedCardFields {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const joined = lines.join(' ');
  const result: ParsedCardFields = {};

  // Member / ID / Passport number
  const idMatch =
    joined.match(/(?:member\s*id|id\s*#|id\s*no|n[°o]\s*carte|policy|passport|cni)\s*[:#-]?\s*([A-Z0-9-]{6,20})/i) ||
    joined.match(/\b([A-Z]{1,3}\d{6,12}|\d{3}-\d{2,4}-\d{4})\b/);
  if (idMatch) result.number = idMatch[1].toUpperCase();

  // Group number
  const groupMatch = joined.match(/(?:group|grp|groupe)\s*[:#-]?\s*([A-Z0-9-]{3,16})/i);
  if (groupMatch) result.groupNumber = groupMatch[1].toUpperCase();

  // Date DD/MM/YYYY or MM/DD/YYYY or YYYY-MM-DD
  const dateMatch = joined.match(
    /(?:exp|valid|expire|expiration|valide)[^0-9]*(\d{2}[/-]\d{2}[/-]\d{4}|\d{2}\/\d{2}|\d{4}-\d{2}-\d{2})/i,
  );
  if (dateMatch) {
    result.expiryDate = dateMatch[1];
  }

  // Known issuers
  const issuerMatch = joined.match(
    /(32BJ|Empire|BlueCross|Blue\s*Shield|Aetna|Cigna|Progyny|UnitedHealthcare|RMA|Passport|République\s*Française|New\s*York\s*State)/i,
  );
  if (issuerMatch) {
    result.issuer = issuerMatch[0];
  }

  // Holder name heuristic
  const holderMatch = joined.match(/(?:name|nom|holder|titulaire|member)\s*[:\-]?\s*([A-ZÀ-ÿ][a-zà-ÿ]+(?:\s+[A-ZÀ-ÿ][a-zà-ÿ]+){1,2})/i);
  if (holderMatch) {
    result.holderName = holderMatch[1].trim();
  }

  if (lines[0] && lines[0].length <= 40) {
    result.label = lines[0];
  }

  return result;
}

export interface ParsedReceiptFields {
  provider?: string;
  date?: string;
  billedAmount?: number;
  insurancePaid?: number;
  copay?: number;
  outOfPocket?: number;
}

export function parseReceiptTextLocally(rawText: string): ParsedReceiptFields {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const text = lines.join('\n');
  const result: ParsedReceiptFields = {};

  if (lines[0]) {
    result.provider = lines[0].slice(0, 48);
  }

  // Date normalization (YYYY-MM-DD, MM/DD/YYYY, DD/MM/YYYY)
  const isoDate = text.match(/\b(20\d{2}-\d{2}-\d{2})\b/);
  if (isoDate) {
    result.date = isoDate[1];
  } else {
    const slashDate = text.match(/\b(\d{1,2})\/(\d{1,2})\/(20\d{2})\b/);
    if (slashDate) {
      const a = Number(slashDate[1]);
      const b = Number(slashDate[2]);
      const y = slashDate[3];
      // If first number > 12 it is DD/MM/YYYY; else assume MM/DD/YYYY (US receipt)
      const month = a > 12 ? b : a;
      const day = a > 12 ? a : b;
      result.date = `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    }
  }

  const extractMoney = (pattern: RegExp): number | undefined => {
    const m = text.match(pattern);
    if (!m) return undefined;
    const val = parseFloat(m[1].replace(/,/g, ''));
    return Number.isFinite(val) ? val : undefined;
  };

  result.billedAmount =
    extractMoney(/(?:billed|total\s*charges|montant\s*factur[ée]|gross|total)\s*[:$]?\s*\$?\s*(\d[\d,]*\.\d{2}|\d[\d,]*)/i);
  result.insurancePaid =
    extractMoney(/(?:insurance\s*paid|plan\s*paid|rembours[ée]|mutuelle|assurance)\s*[:$]?\s*\$?\s*(\d[\d,]*\.\d{2}|\d[\d,]*)/i);
  result.copay =
    extractMoney(/(?:copay|co-pay|ticket\s*mod[ée]rateur)\s*[:$]?\s*\$?\s*(\d[\d,]*\.\d{2}|\d[\d,]*)/i);
  result.outOfPocket =
    extractMoney(/(?:patient\s*resp|amount\s*due|out[\s-]of[\s-]pocket|reste\s*[àa]\s*charge|balance\s*due|you\s*owe)\s*[:$]?\s*\$?\s*(\d[\d,]*\.\d{2}|\d[\d,]*)/i);

  if (result.billedAmount !== undefined && result.outOfPocket === undefined) {
    const ins = result.insurancePaid ?? 0;
    result.outOfPocket = Math.max(0, Number((result.billedAmount - ins).toFixed(2)));
  }

  return result;
}

// ---------------------------------------------------------------------------
// 4. On-Device PDF Exports (jsPDF — Zero Server Calls)
// ---------------------------------------------------------------------------

export function exportDoctorVisitPdf(params: {
  profile: HouseholdProfile;
  logs: DailyLogEntry[];
  medications: SharedMedication[];
  rangeDays: 14 | 30 | 9999;
  lang: Language;
  gestationalLabel: string;
}): void {
  const { profile, logs, medications, rangeDays, lang, gestationalLabel } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const cutoff = Date.now() - rangeDays * 86400000;
  const filtered = logs
    .filter((l) => rangeDays === 9999 || new Date(`${l.date}T12:00:00`).getTime() >= cutoff)
    .sort((a, b) => b.date.localeCompare(a.date));

  let y = 48;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(36, 23, 17);
  doc.text(
    lang === 'fr' ? 'Maman & Bébé — Résumé de Visite Médicale' : 'Maman & Bébé — Doctor Visit Summary',
    42,
    y,
  );
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(100, 82, 68);
  const rangeLabel =
    rangeDays === 9999
      ? lang === 'fr'
        ? 'Historique complet'
        : 'All-time history'
      : lang === 'fr'
        ? `${rangeDays} derniers jours`
        : `Last ${rangeDays} days`;
  doc.text(
    `${profile.momName} & ${profile.partnerName} · ${gestationalLabel} · EDD: ${formatDateLocalized(profile.dueDate, lang)} · ${rangeLabel}`,
    42,
    y,
  );
  y += 16;
  doc.text(`${profile.obName} · ${profile.hospitalName} · ${profile.insurancePlan}`, 42, y);
  y += 24;

  // Active Medications
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(36, 23, 17);
  doc.text(lang === 'fr' ? 'Médicaments quotidiens actifs' : 'Active Daily Medications', 42, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  for (const med of medications) {
    doc.text(
      `• ${med.name} (${med.dosage}) — ${lang === 'fr' ? med.scheduleFr : med.scheduleEn}`,
      48,
      y,
    );
    y += 14;
  }
  y += 14;

  // Daily Logs Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(lang === 'fr' ? 'Relevés quotidiens (Poids, Tension, Symptômes)' : 'Daily Health Logs (Weight, BP, Symptoms)', 42, y);
  y += 18;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);

  if (filtered.length === 0) {
    doc.text(lang === 'fr' ? 'Aucune entrée sur cette période.' : 'No entries recorded in this range.', 48, y);
  } else {
    for (const entry of filtered) {
      if (y > 760) {
        doc.addPage();
        y = 48;
      }
      const bp = entry.bpSystolic && entry.bpDiastolic ? `${entry.bpSystolic}/${entry.bpDiastolic} mmHg` : '—';
      const wt = entry.weightLbs ? `${entry.weightLbs} lbs` : '—';
      const water = entry.waterMl ? `${entry.waterMl} ml` : '—';
      doc.setFont('helvetica', 'bold');
      doc.text(`${formatDateLocalized(entry.date, lang)}  |  ${wt}  |  BP: ${bp}  |  H2O: ${water}`, 48, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      const detail = `${entry.symptoms.length ? `[${entry.symptoms.join(', ')}] ` : ''}${entry.notes || '—'}`;
      const wrapped = doc.splitTextToSize(detail, 500);
      doc.text(wrapped, 54, y);
      y += wrapped.length * 12 + 8;
    }
  }

  doc.save(`maman-bebe-visit-summary-${rangeDays === 9999 ? 'all' : `${rangeDays}d`}.pdf`);
}

const EXPENSE_PDF_CATEGORIES: Record<string, { fr: string; en: string }> = {
  medication_prescriptions: { fr: 'Médicaments & Ordonnances', en: 'Medication & Prescriptions' },
  copayments_consultations: { fr: 'Copays & Consultations', en: 'Copayments & Consultations' },
  medical_bills: { fr: 'Factures Médicales', en: 'Medical Bills' },
  maternity_hospital: { fr: 'Maternité & Séjour Hôpital', en: 'Maternity & Hospital Stay' },
  baby_equipment: { fr: 'Équipement Bébé', en: 'Baby Equipment' },
  clothing_care: { fr: 'Vêtements & Soins Bébé', en: 'Clothing & Care' },
  other: { fr: 'Autre', en: 'Other' },
};

export function exportExpensesPdf(params: {
  profile: HouseholdProfile;
  expenses: ExpenseItem[];
  lang: Language;
}): void {
  const { profile, expenses, lang } = params;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 46;

  const totalBilled = expenses.reduce((s, e) => s + e.billedAmount, 0);
  const totalIns = expenses.reduce((s, e) => s + e.insurancePaid, 0);
  const totalCopay = expenses.reduce((s, e) => s + e.copay, 0);
  const totalOop = expenses.reduce((s, e) => s + e.outOfPocket, 0);
  const totalHsa = expenses.filter((e) => e.hsaEligible).reduce((s, e) => s + e.outOfPocket, 0);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(36, 23, 17);
  doc.text(
    lang === 'fr'
      ? 'Maman & Bébé — Résumé Imprimable Dépenses & HSA/FSA'
      : 'Maman & Bébé — Printable Medical & Baby Expenses Summary',
    40,
    y,
  );
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 82, 68);
  doc.text(
    `${profile.momName} & ${profile.partnerName} · ${profile.insurancePlan} · ${expenses.length} ${lang === 'fr' ? 'reçus suivis' : 'receipts tracked'}`,
    40,
    y,
  );
  y += 20;

  // Summary Box
  doc.setFillColor(250, 246, 240);
  doc.setDrawColor(224, 212, 198);
  doc.roundedRect(40, y - 10, 515, 44, 6, 6, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(36, 23, 17);
  doc.text(
    `${lang === 'fr' ? 'Total Facturé' : 'Total Billed'}: ${formatCurrency(totalBilled, lang)}   |   ${lang === 'fr' ? 'Assurance' : 'Insurance Paid'}: ${formatCurrency(totalIns, lang)}   |   Copays: ${formatCurrency(totalCopay, lang)}`,
    52,
    y + 7,
  );
  doc.text(
    `${lang === 'fr' ? 'Reste à charge (OOP)' : 'Out-of-Pocket Paid'}: ${formatCurrency(totalOop, lang)}   |   ${lang === 'fr' ? 'Éligible HSA/FSA' : 'HSA/FSA Eligible'}: ${formatCurrency(totalHsa, lang)}`,
    52,
    y + 23,
  );
  y += 54;

  for (const exp of expenses) {
    if (y > 740) {
      doc.addPage();
      y = 48;
    }
    const catLabel = EXPENSE_PDF_CATEGORIES[exp.category]?.[lang] ?? exp.category;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(36, 23, 17);
    doc.text(
      `${formatDateLocalized(exp.date, lang)}  ·  ${exp.provider}  [${catLabel}]`,
      40,
      y,
    );
    y += 13;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(70, 58, 48);
    const descLine = `${exp.description}${exp.facilitySubtitle ? ` (${exp.facilitySubtitle})` : ''}`;
    const wrappedDesc = doc.splitTextToSize(descLine, 510);
    doc.text(wrappedDesc, 46, y);
    y += wrappedDesc.length * 11.5;

    if (exp.lineItems && exp.lineItems.length > 0) {
      doc.setTextColor(105, 90, 78);
      const itemsText = `${lang === 'fr' ? 'Détails : ' : 'Line items: '}${exp.lineItems.join(' ; ')}`;
      const wrappedItems = doc.splitTextToSize(itemsText, 505);
      doc.text(wrappedItems, 46, y);
      y += wrappedItems.length * 11;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(36, 23, 17);
    doc.text(
      `${lang === 'fr' ? 'Facturé' : 'Billed'}: ${formatCurrency(exp.billedAmount, lang)}   |   ${lang === 'fr' ? 'Assurance' : 'Insurance'}: ${formatCurrency(exp.insurancePaid, lang)}   |   Copay: ${formatCurrency(exp.copay, lang)}   |   OOP: ${formatCurrency(exp.outOfPocket, lang)}${exp.hsaEligible ? '   |   HSA/FSA' : ''}`,
      46,
      y + 2,
    );
    y += 20;
  }

  doc.save('maman-bebe-expenses-summary.pdf');
}

export interface MedSafetyItem {
  id: string;
  nameFr: string;
  nameEn: string;
  categoryFr: string;
  categoryEn: string;
  tier: 'safe' | 'caution' | 'avoid';
  summaryFr: string;
  summaryEn: string;
}

export function exportMedicationSafetyPdf(items: MedSafetyItem[], lang: Language): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  let y = 48;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(36, 23, 17);
  doc.text(
    lang === 'fr' ? 'Maman & Bébé — Guide Sécurité Médicaments' : 'Maman & Bébé — Medication Safety Guide',
    42,
    y,
  );
  y += 20;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(100, 82, 68);
  doc.text(
    lang === 'fr'
      ? 'Guide hors-ligne informatif. Confirmez toujours avec votre médecin ou pharmacien.'
      : 'Offline reference guide. Always confirm medication choices with your OB-GYN or pharmacist.',
    42,
    y,
  );
  y += 22;

  for (const item of items) {
    if (y > 750) {
      doc.addPage();
      y = 48;
    }
    const tierText =
      item.tier === 'safe'
        ? lang === 'fr'
          ? 'GÉNÉRALEMENT AUTORISÉ'
          : 'GENERALLY SAFE'
        : item.tier === 'caution'
          ? lang === 'fr'
            ? 'AVIS MÉDICAL REQUIS'
            : 'USE WITH CAUTION'
          : lang === 'fr'
            ? 'À ÉVITER'
            : 'AVOID';

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(36, 23, 17);
    doc.text(`${lang === 'fr' ? item.nameFr : item.nameEn}  [${tierText}]`, 42, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 68, 58);
    const wrapped = doc.splitTextToSize(lang === 'fr' ? item.summaryFr : item.summaryEn, 505);
    doc.text(wrapped, 48, y);
    y += wrapped.length * 12 + 10;
  }

  doc.save('maman-bebe-medication-safety.pdf');
}
