// On-device OCR (tesseract.js + pdfjs-dist) and regex parsers. No external AI.
// Heavy libraries are imported lazily inside extractLocalText so SSR never loads them.

export type OcrProgress = (progress: number, status?: string) => void;

export async function extractLocalText(file: File, onProgress?: OcrProgress): Promise<string> {
  if (typeof window === "undefined") throw new Error("Le scan fonctionne uniquement dans le navigateur.");
  if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) return extractPdf(file, onProgress);
  if (file.type.startsWith("image/")) return ocrImage(file, onProgress);
  throw new Error("Format non pris en charge : choisissez une image ou un PDF.");
}

async function ocrImage(source: File | HTMLCanvasElement, onProgress?: OcrProgress, base = 0, span = 100): Promise<string> {
  const Tesseract = (await import("tesseract.js")).default;
  onProgress?.(base, "Préparation du lecteur…");
  const worker = await Tesseract.createWorker("eng+fra", 1, {
    workerPath: "/ocr/worker.min.js",
    corePath: "/ocr/core",
    langPath: "/ocr/lang",
    logger: (m: { status: string; progress: number }) => {
      if (m.status === "recognizing text") onProgress?.(Math.round(base + m.progress * span), "Lecture du texte…");
      else onProgress?.(base, m.status);
    },
  });
  try {
    const prepared = await preprocessImage(source);
    let res = await worker.recognize(prepared, { rotateAuto: true });
    if (res.data.confidence < 70) {
      for (const angle of [90, 180, 270]) {
        const rotated = document.createElement("canvas");
        rotated.width = angle === 180 ? prepared.width : prepared.height;
        rotated.height = angle === 180 ? prepared.height : prepared.width;
        const ctx = rotated.getContext("2d");
        if (!ctx) continue;
        ctx.translate(rotated.width / 2, rotated.height / 2);
        ctx.rotate((angle * Math.PI) / 180);
        ctx.drawImage(prepared, -prepared.width / 2, -prepared.height / 2);
        const candidate = await worker.recognize(rotated, { rotateAuto: true });
        if (candidate.data.confidence > res.data.confidence) res = candidate;
        if (res.data.confidence >= 82) break;
      }
    }
    onProgress?.(base + span, "Terminé");
    return res.data.text ?? "";
  } finally {
    await worker.terminate();
  }
}

/**
 * Soft grayscale contrast stretch (preserves text on holographic/colored ID cards
 * such as NY State IDs where hard black/white thresholding destroys characters).
 */
async function preprocessImage(source: File | HTMLCanvasElement): Promise<HTMLCanvasElement> {
  const image = source instanceof File ? await createImageBitmap(source, { imageOrientation: "from-image" }) : source;
  const canvas = document.createElement("canvas");
  const maxDim = Math.max(image.width, image.height);
  const scale = maxDim < 1400 ? Math.min(2.5, 1800 / maxDim) : Math.min(1.5, 2400 / maxDim);
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Impossible de préparer la photo.");
  ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
  if (image instanceof ImageBitmap) image.close();

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const px = imgData.data;
  let min = 255;
  let max = 0;
  for (let i = 0; i < px.length; i += 4) {
    const lum = Math.round((px[i] ?? 0) * 0.299 + (px[i + 1] ?? 0) * 0.587 + (px[i + 2] ?? 0) * 0.114);
    px[i] = lum;
    if (lum < min) min = lum;
    if (lum > max) max = lum;
  }
  const range = Math.max(1, max - min);
  for (let i = 0; i < px.length; i += 4) {
    const norm = ((px[i]! - min) / range) * 255;
    const contrasted = Math.max(0, Math.min(255, Math.round((norm - 128) * 1.35 + 128)));
    px[i] = contrasted;
    px[i + 1] = contrasted;
    px[i + 2] = contrasted;
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

async function extractPdf(file: File, onProgress?: OcrProgress): Promise<string> {
  const pdfjsLib = await import("pdfjs-dist");
  pdfjsLib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
  onProgress?.(5, "Ouverture du PDF…");
  const doc = await pdfjsLib.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    cMapUrl: "/pdfjs/cmaps/",
    cMapPacked: true,
    standardFontDataUrl: "/pdfjs/standard_fonts/",
    wasmUrl: "/pdfjs/wasm/",
  }).promise;
  const pages = Math.min(doc.numPages, 4);
  let text = "";
  for (let i = 1; i <= pages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    let previousY: number | null = null;
    for (const item of content.items) {
      if (!("str" in item)) continue;
      const y = item.transform[5] ?? 0;
      if (previousY !== null && Math.abs(y - previousY) > 3) text += "\n";
      text += item.str + (item.hasEOL ? "\n" : " ");
      previousY = y;
    }
    text += "\n";
    onProgress?.(5 + Math.round((i / pages) * 30), `Page ${i}/${pages}`);
  }
  if (text.trim().length >= 20) {
    onProgress?.(100, "Terminé");
    return text;
  }
  const page = await doc.getPage(1);
  const viewport = page.getViewport({ scale: 2.0 });
  const canvas = document.createElement("canvas");
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Impossible de lire ce PDF.");
  await page.render({ canvasContext: ctx, viewport, canvas }).promise;
  return ocrImage(canvas, onProgress, 35, 65);
}

/** Crisp, color-preserving card preview. OCR preprocessing never becomes the saved image. */
export const WALLET_PHOTO_MAX_WIDTH = 1600;
export const WALLET_PHOTO_QUALITY = 0.92;

export async function prepareCardPhoto(file: File): Promise<HTMLCanvasElement> {
  if (typeof window === "undefined") throw new Error("Browser required");
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdfjs = await import("pdfjs-dist");
    pdfjs.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.mjs";
    const task = pdfjs.getDocument({
      data: new Uint8Array(await file.arrayBuffer()),
      cMapUrl: "/pdfjs/cmaps/",
      cMapPacked: true,
      standardFontDataUrl: "/pdfjs/standard_fonts/",
      wasmUrl: "/pdfjs/wasm/",
    });
    const doc = await task.promise;
    try {
      const page = await doc.getPage(1);
      const viewport = page.getViewport({ scale: 2.0 });
      const canvas = document.createElement("canvas");
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("Impossible de lire ce PDF.");
      await page.render({ canvasContext: ctx, viewport, canvas }).promise;
      return canvas;
    } finally {
      await task.destroy();
    }
  }
  const image = await createImageBitmap(file, { imageOrientation: "from-image" });
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    image.close();
    throw new Error("Impossible de préparer la photo.");
  }
  ctx.drawImage(image, 0, 0);
  image.close();
  return canvas;
}

export async function cardPhotoFile(canvas: HTMLCanvasElement, name: string): Promise<File> {
  const scale = Math.min(1, WALLET_PHOTO_MAX_WIDTH / canvas.width);
  const output = document.createElement("canvas");
  output.width = Math.round(canvas.width * scale);
  output.height = Math.round(canvas.height * scale);
  const ctx = output.getContext("2d");
  if (!ctx) throw new Error("Impossible de préparer la photo.");
  ctx.drawImage(canvas, 0, 0, output.width, output.height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    output.toBlob((b) => (b ? resolve(b) : reject(new Error("Impossible de préparer la photo."))), "image/jpeg", WALLET_PHOTO_QUALITY)
  );
  return new File([blob], name.replace(/\.[^.]+$/, "") + ".jpg", { type: "image/jpeg" });
}

export async function scanCardPhoto(file: File, onProgress?: OcrProgress) {
  const canvas = await prepareCardPhoto(file);
  const photo = await cardPhotoFile(canvas, file.name);
  const text = await ocrImage(canvas, onProgress);
  return { photo, text };
}

// ---------- helpers ----------
const lines = (t: string) => t.split(/\r?\n/).map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);

/** Handles both US (MM/DD/YYYY) and European (DD/MM/YYYY) dates safely into YYYY-MM-DD */
export function normalizeDate(raw: string): string {
  const cleaned = raw.replace(/\s*([/.\-])\s*/g, "$1").trim();
  let m = cleaned.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  if (m) return `${m[1]}-${m[2]!.padStart(2, "0")}-${m[3]!.padStart(2, "0")}`;
  m = cleaned.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})\b/);
  if (m) {
    const y = m[3]!.length === 2 ? (Number(m[3]) > 35 ? `19${m[3]}` : `20${m[3]}`) : m[3]!;
    const a = Number(m[1]);
    const b = Number(m[2]);
    // a > 12 → a must be the day; b > 12 → b must be the day; otherwise default to European DD-MM
    const firstIsDay = a > 12 || b <= 12;
    const day = firstIsDay ? a : b;
    const month = firstIsDay ? b : a;
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return `${y}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }
  }
  return "";
}

const CURRENCY_CODE_SOURCE = String.raw`(?:USD|EUR|GBP|CAD|AUD|CHF)`;
const CURRENCY_SYMBOL_SOURCE = String.raw`[$€£¥₹]`;
const CURRENCY_PREFIX_SOURCE = String.raw`(?:(?:(?:USD|EUR|GBP|CAD|AUD|CHF)|[$€£¥₹])\s*)+`;
const CURRENCY_SUFFIX_SOURCE = String.raw`(?:\s*(?:(?:USD|EUR|GBP|CAD|AUD|CHF)|[$€£¥₹]))+`;
const RECEIPT_NUMBER_SOURCE = String.raw`\d+(?:[ \u00a0\u202f,.'’]\d+)*`;

/** Amount after a known label; currency is optional and digit count is unlimited. */
export const RECEIPT_AMOUNT_SOURCE = `(?<![\\d.,])(?:(?:${CURRENCY_PREFIX_SOURCE})?${RECEIPT_NUMBER_SOURCE}(?:${CURRENCY_SUFFIX_SOURCE})?)(?![\\d.,])`;
/** Amount that must include a currency symbol or code, used for whole-receipt fallbacks. */
export const RECEIPT_MONEY_SOURCE = `(?<![\\d.,])(?:(?:${CURRENCY_PREFIX_SOURCE})${RECEIPT_NUMBER_SOURCE}(?:${CURRENCY_SUFFIX_SOURCE})?|(?:${CURRENCY_PREFIX_SOURCE})?${RECEIPT_NUMBER_SOURCE}(?:${CURRENCY_SUFFIX_SOURCE}))(?![\\d.,])`;
/** Labeled amount with optional accounting parentheses, for example ($10,789.80). */
export const RECEIPT_TOKEN_SOURCE = `\\(?\\s*${RECEIPT_AMOUNT_SOURCE}\\s*\\)?`;

export function parseReceiptAmount(value: string): number | null {
  let cleaned = value
    .replace(/[()]/g, "")
    .replace(new RegExp(CURRENCY_CODE_SOURCE, "gi"), "")
    .replace(new RegExp(CURRENCY_SYMBOL_SOURCE, "g"), "")
    .replace(/[\s\u00a0\u202f'’]/g, "");
  if (!/^\d[\d.,]*$/.test(cleaned)) return null;

  const comma = cleaned.lastIndexOf(",");
  const dot = cleaned.lastIndexOf(".");
  if (comma >= 0 && dot >= 0) {
    const decimal = Math.max(comma, dot);
    const grouping = decimal === comma ? /\./g : /,/g;
    cleaned = cleaned.replace(grouping, "");
    const decimalIndex = cleaned.lastIndexOf(decimal === comma ? "," : ".");
    cleaned = `${cleaned.slice(0, decimalIndex).replace(/[.,]/g, "")}.${cleaned.slice(decimalIndex + 1)}`;
  } else if (comma >= 0) {
    if (/,\d{1,2}$/.test(cleaned)) {
      cleaned = `${cleaned.slice(0, comma).replace(/,/g, "")}.${cleaned.slice(comma + 1)}`;
    } else {
      cleaned = cleaned.replace(/,/g, "");
    }
  } else if (dot >= 0) {
    if (/\.\d{1,2}$/.test(cleaned)) {
      cleaned = `${cleaned.slice(0, dot).replace(/\./g, "")}.${cleaned.slice(dot + 1)}`;
    } else {
      cleaned = cleaned.replace(/\./g, "");
    }
  }

  if (!/^\d+(?:\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  return Number.isFinite(amount) ? Math.round(amount * 100) / 100 : null;
}

// ---------- cards ----------
export type CardCategory = "ID_CARD" | "INSURANCE" | "MUTUAL" | "VITAL" | "MEMBERSHIP";

export function parseCardData(rawText: string) {
  const t = rawText;
  const low = t.toLowerCase();
  const category: CardCategory = /carte\s*vitale|assurance\s*maladie|ameli/.test(low)
    ? "VITAL"
    : /mutuelle|compl[ée]mentaire|tiers\s*payant/.test(low)
      ? "MUTUAL"
      : /new\s*york|identit[ée]|identity|identification\s*card|passport|passeport|permis|driver|nationalit/.test(low)
        ? "ID_CARD"
        : /assurance|insurance|health|sant[ée]|member\s*services|progyny|anthem|medicaid|aetna|cigna|united/.test(low)
          ? "INSURANCE"
          : "MEMBERSHIP";
  const grab = (re: RegExp) => t.match(re)?.[1]?.trim() ?? "";
  const memberId =
    grab(/(?:member\s*id|id\s*(?:no|number|#)|n[°o]\s*(?:d['’]?\s*)?(?:adh[ée]rent|membre|assur[ée]|s[ée]curit[ée]\s*sociale)|num[ée]ro(?:\s*d['’]adh[ée]rent)?|card\s*(?:no|number))\s*[:#]?\s*([A-Z0-9][A-Z0-9 \-]{4,24}[A-Z0-9])/i) ||
    grab(/\b(\d{3}[\s\-]\d{3}[\s\-]\d{3})\b/) ||
    grab(/\b([12]\s?\d{2}\s?\d{2}\s?\d{2}\s?\d{3}\s?\d{3}(?:\s?\d{2})?)\b/) ||
    grab(/\b([A-Z]{0,3}\d{6,14})\b/);
  const groupNumber = grab(/(?:group|groupe|grp|contrat|policy)\s*(?:no|number|n[°o]|#)?\s*[:#]?\s*([A-Z0-9\-]{3,20})/i);
  const exp = grab(/(?:exp(?:iration|ire[sz]?)?|valable\s*jusqu['’]au|valid\s*(?:thru|until)|fin\s*de\s*validit[ée])\s*[:.]?\s*(\d{1,4}[-/.]\d{1,2}(?:[-/.]\d{2,4})?)/i);
  let expirationDate = exp ? normalizeDate(exp) || exp : "";
  if (!expirationDate) {
    const any = t.match(/\b\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\b/g);
    if (any && any.length) expirationDate = normalizeDate(any[any.length - 1]!);
  }
  let holderName = grab(/(?:nom|name|titulaire|holder|b[ée]n[ée]ficiaire|member)\s*(?:name)?\s*[:]\s*([A-Za-zÀ-ÿ' \-]{3,40})/i);
  if (!holderName) {
    const cand = lines(t).find(
      (l) =>
        /^[A-ZÀ-Ý' \-]{5,40}$/.test(l) &&
        l.trim().split(" ").length >= 2 &&
        !/NEW\s*YORK|STATE|IDENTIFICATION|CARTE|ASSURANCE|MUTUELLE|INSURANCE|SANTE|SANTÉ|HEALTH|USA/.test(l)
    );
    holderName = cand ?? "";
  }
  const title =
    lines(t).find((l) => /new\s*york|mutuelle|assurance|insurance|vitale|health|progyny|anthem|medicaid/i.test(l) && l.length <= 50) ??
    { VITAL: "Carte Vitale", MUTUAL: "Mutuelle", INSURANCE: "Assurance Santé", ID_CARD: "Carte d'identité", MEMBERSHIP: "Adhésion / Pass" }[category];
  return {
    title,
    category,
    holderName: holderName.replace(/\s+/g, " ").trim(),
    expirationDate,
    memberId: memberId.replace(/\s+/g, " ").trim(),
    groupNumber,
  };
}

// ---------- receipts (Progyny, US Medical EOBs, Pharmacy & French receipts) ----------
export function parseReceiptData(rawText: string) {
  const ls = lines(rawText);

  const findLabeledAmount = (patterns: RegExp[], exclude?: RegExp): number => {
    for (const re of patterns) {
      for (let idx = 0; idx < ls.length; idx++) {
        const line = ls[idx]!;
        if (!re.test(line)) continue;
        if (exclude && exclude.test(line)) continue;
        const slice = line.slice(Math.max(0, line.search(re)));
        const windowText = `${slice} ${ls[idx + 1] ?? ""}`;
        const matches = windowText.match(new RegExp(RECEIPT_TOKEN_SOURCE, "g"));
        if (matches && matches.length > 0) {
          const val = parseReceiptAmount(matches[matches.length - 1]!);
          if (val !== null && val >= 0) return Math.round(val * 100) / 100;
        }
      }
    }
    return 0;
  };

  let billedAmount = findLabeledAmount(
    [
      /total\s*(?:billed|charges?|amount|ttc)/i,
      /billed\s*amount/i,
      /montant\s*total/i,
      /subtotal|sous[-\s]?total/i,
      /\btotal\b/i,
    ],
    /insurance|plan\s*paid|covered|out\s*of\s*pocket|copay/i
  );

  const insuranceCovered = findLabeledAmount([
    /(?:insurance|plan|progyny|benefit|health\s*plan)\s*(?:paid|covered|payment|benefit)/i,
    /amount\s*covered|covered\s*amount/i,
    /assurance\s*couverte|pris\s*en\s*charge|remboursement/i,
    /contractual\s*adjustment|allowed\s*amount/i,
  ]);

  const copay = findLabeledAmount([
    /\bco[-\s]?pay(?:ment)?\b/i,
    /ticket\s*mod[ée]rateur/i,
  ]);

  const deductible = findLabeledAmount([
    /\bdeductible\b/i,
    /\bfranchise\b/i,
  ]);

  let outOfPocket = findLabeledAmount([
    /(?:patient|member|your)\s*(?:responsibility|share|portion|owes?|balance|due)/i,
    /out[-\s]?of[-\s]?pocket/i,
    /amount\s*due|balance\s*due|you\s*pay|total\s*due/i,
    /pay[ée]\s*de\s*votre\s*poche|reste\s*[àa]\s*charge|net\s*[àa]\s*payer/i,
  ]);

  const tax = findLabeledAmount([/\btax(?:es)?\b|\btva\b/i]);

  const allAmounts = (rawText.match(new RegExp(RECEIPT_MONEY_SOURCE, "g")) ?? [])
    .map((s) => parseReceiptAmount(s) ?? 0)
    .filter((n) => n > 0);

  if (!billedAmount && allAmounts.length > 0) {
    billedAmount = Math.max(...allAmounts);
  }
  if (!outOfPocket) {
    if (copay > 0) {
      outOfPocket = copay;
    } else if (billedAmount > 0 && insuranceCovered > 0 && billedAmount >= insuranceCovered) {
      outOfPocket = Math.round((billedAmount - insuranceCovered) * 100) / 100;
    } else if (billedAmount > 0 && insuranceCovered === 0) {
      outOfPocket = billedAmount;
    }
  }
  if (!billedAmount && (insuranceCovered > 0 || outOfPocket > 0)) {
    billedAmount = Math.round((insuranceCovered + outOfPocket) * 100) / 100;
  }

  const dm =
    rawText.match(/(?:service\s*date|date\s*of\s*service|statement\s*date|date)\s*[:.]?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/i)?.[1] ||
    rawText.match(/\b\d{4}-\d{1,2}-\d{1,2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{4}\b/)?.[0] ||
    "";
  const date = dm ? normalizeDate(dm) : "";

  const knownProvider =
    rawText.match(
      /Progyny|CVS\s*Pharmacy|CVS|Walgreens|Duane\s*Reade|Mount\s*Sinai|NYU\s*Langone|Weill\s*Cornell|Cornell|Quest\s*Diagnostics|Labcorp|RMA\s*of\s*New\s*York|CCRM|Columbia\s*Fertility|Alto\s*Pharmacy|Freedom\s*Fertility|Village\s*Fertility/i
    )?.[0] ?? "";

  const noise = /^(ticket|re[çc]u|receipt|facture|invoice|statement|explanation|tel|t[ée]l|www|http|siret|tva|date|page|merci|bienvenue|welcome|\d)/i;
  const headerLine = ls
    .slice(0, 8)
    .find((l) => l.length >= 3 && l.length <= 55 && /[A-Za-zÀ-ÿ]{3}/.test(l) && !noise.test(l));

  const merchant = knownProvider || headerLine || "";
  const medication =
    ls.find((l) => /\b(?:rx|gonal|follistim|menopur|cetrotide|ganirelix|ovidrel|lupron|progesterone|estradiol|endometrin|crinone|letrozole|clomid|ultrasound|monitoring|retrieval|transfer|embryo|lab)\b/i.test(l)) ??
    "";

  const title = merchant && medication ? `${merchant} — ${medication}` : merchant || medication || "Dépense";

  const low = rawText.toLowerCase();
  const category = /prx|\brx\b|j\d{4}|novarel|pharmacy|pharmacie|medication|prescription|gonal|menopur|progesterone|estradiol/.test(low)
    ? "Médicaments & Ordonnances"
    : /co[-\s]?pay|consultation|visit|office/.test(low)
      ? "Co-paiement & Consultations"
      : /progyny|hospital|clinic|ultrasound|lab|fertility|ivf|fiv|medical|bill|statement/.test(low)
        ? "Factures Médicales"
        : "Autre";

  return {
    title,
    merchant,
    date,
    category,
    amount: outOfPocket,
    billedAmount,
    insuranceCovered,
    copay,
    deductible,
    outOfPocket,
    tax,
    medication,
    rawText,
  };
}

// ---------- business cards ----------
export type ContactCategory = "gyneco" | "pediatre" | "medecin" | "pharmacie" | "clinique" | "autre";

export function parseBusinessCardData(rawText: string) {
  const ls = lines(rawText);
  const low = rawText.toLowerCase();
  const specialtyCategory: ContactCategory = /pharmacie|pharmacy/.test(low)
    ? "pharmacie"
    : /gyn[ée]co|obst[ée]tric|fertilit|ivf|fiv|sage[-\s]?femme|midwife/.test(low)
      ? "gyneco"
      : /p[ée]diatr/.test(low)
        ? "pediatre"
        : /laboratoire|labcorp|quest|clinique|clinic|h[ôo]pital|hospital|maternit/.test(low)
          ? "clinique"
          : /m[ée]decin|doctor|dr\.?\b/.test(low)
            ? "medecin"
            : "autre";
  const name = ls.find((l) => /\bdr\.?\s+|docteur\b/i.test(l)) ?? ls[0] ?? "";
  const clinicOrPractice =
    ls.find((l) => /clinique|clinic|h[ôo]pital|hospital|maternit|center|centre|practice|associates|medical/i.test(l) && l !== name) ?? "";
  const phones = rawText.match(/(?:\+?\d[\d\s().\-]{7,}\d)/g) ?? [];
  const phone = phones[0]?.trim() ?? "";
  const secondaryPhone = phones[1]?.trim() ?? "";
  const email = rawText.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)?.[0] ?? "";
  const website = rawText.match(/(?:https?:\/\/)?(?:www\.)[a-z0-9.-]+\.[a-z]{2,}(?:\/\S*)?/i)?.[0] ?? "";
  const address = ls.find((l) => /\b\d{5}\b/.test(l)) ?? "";
  return { name, clinicOrPractice, specialtyCategory, phone, secondaryPhone, email, website, address };
}
