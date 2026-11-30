import {
  parseReceiptAmount,
  parseReceiptData,
  RECEIPT_AMOUNT_SOURCE,
  RECEIPT_MONEY_SOURCE,
  RECEIPT_TOKEN_SOURCE,
} from './localOcrParser';
import { usDate } from './localCardOcr';

export function receiptDate(raw: string): string {
  const matches = raw.match(/\d{4}-\d{2}-\d{2}|\d{1,2}[/.-]\d{1,2}[/.-]\d{2,4}|(?<!\d)\d{8}(?!\d)/g) || [];
  for (const match of matches) {
    const normalized = /^\d{8}$/.test(match) ? `${match.slice(0, 2)}/${match.slice(2, 4)}/${match.slice(4)}` : match;
    const date = usDate(normalized);
    if (date) return date;
  }
  return '';
}

export function parseLocalReceipt(raw: string, filename = '') {
  const base = parseReceiptData(raw);
  const ls = raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean);

  const parseNum = parseReceiptAmount;

  const amount = (pattern: RegExp, exclude?: RegExp): number | null => {
    for (let index = 0; index < ls.length; index++) {
      const line = ls[index] || '';
      const match = line.match(pattern);
      if (!match || match.index === undefined) continue;
      if (exclude && exclude.test(line)) continue;

      const tail = line.slice(match.index + match[0].length);
      const tailMatch = tail.match(new RegExp(RECEIPT_TOKEN_SOURCE));
      if (tailMatch) return parseNum(tailMatch[0]);

      const nextLine = ls[index + 1] || '';
      const nextMatches = nextLine.match(new RegExp(RECEIPT_TOKEN_SOURCE, 'g'));
      const nonAmountText = nextLine.replace(new RegExp(RECEIPT_TOKEN_SOURCE, 'g'), '').trim();
      if (nextMatches && nextMatches.length > 0 && !nonAmountText) {
        const prefix = line.slice(0, match.index);
        const colIndex = (prefix.match(/\b(?:CHARGES|BILLED|ALLOWED|INSURANCE|PLAN|PROGYNY|COVERED|COPAY|CO-PAY|DEDUCTIBLE|PATIENT|BALANCE|RESPONSIBILITY|OWES|DUE|PAID)\b/gi) || []).length;
        const picked = nextMatches[Math.min(colIndex, nextMatches.length - 1)] || nextMatches[0];
        return parseNum(picked);
      }
    }
    return null;
  };

  // Match explicit billed/charges labels (excluding "Total Paid" and "Balance Due")
  let billed = amount(
    /\b(?:TOTAL\s*BILLED|BILLED(?:\s*AMOUNT)?|TOTAL\s*CHARGES?|CHARGES|GROSS\s*CHARGES?|MONTANT\s*TOTAL|TOTAL\s*FACTUR[ÉE]|FACTUR[ÉE]|SUBTOTAL)\s*[:]?/i,
    /PAID|DUE|INSURANCE|PLAN\s*PAID|COVERED|COPAY|OUT\s*OF\s*POCKET/i
  );

  // Match parenthesized insurance credits like ($172.55) on Progyny statements
  const parenCredit = raw.match(new RegExp(`\\(\\s*${RECEIPT_AMOUNT_SOURCE}\\s*\\)`))?.[0];
  let insurance =
    amount(
      /\b(?:INSURANCE(?:\s*PAID|\s*COVERED|\s*PAYMENT)?|ASSURANCE(?:\s*(?:PAY[ÉE]E?|COUVERTE|REMBOURS[ÉE]E?))?|PLAN\s*PAID|PROGYNY(?:\s*PAID|\s*BENEFIT)|COVERED(?:\s*AMOUNT)?|BENEFIT\s*PAID|CONTRACTUAL\s*ADJUSTMENT|DISCOUNT)\b\s*[:]?/i
    ) ?? (parenCredit ? parseNum(parenCredit) : null);

  const copay = amount(/\bCO[-\s]?PAY(?:MENT)?\b\s*[:]?/i);

  const paid =
    amount(
      /\b(?:OUT[-\s]?OF[-\s]?POCKET(?:\s*PAID)?|PATIENT(?:\s*PAID|\s*RESPONSIBILITY|\s*SHARE|\s*OWES|\s*PORTION)|MEMBER\s*RESPONSIBILITY|YOU\s*PAY|NET\s*PAID|AMOUNT\s*PAID|TOTAL\s*PAID|PAY[ÉE]\s*DE\s*VOTRE\s*POCHE|RESTE\s*[ÀA]\s*CHARGE)\b\s*[:]?/i
    ) ?? amount(/^PAID\b\s*[:]?/i);

  const allDollarValues = (raw.match(new RegExp(RECEIPT_MONEY_SOURCE, 'g')) || [])
    .map((v) => parseNum(v))
    .filter((n): n is number => n !== null && n > 0);

  const maxDollar = allDollarValues.length > 0 ? Math.max(...allDollarValues) : 0;

  if (billed === null || (maxDollar > billed && insurance !== null)) {
    if (maxDollar > 0) billed = maxDollar;
    else if (base.billedAmount && base.billedAmount > 0) billed = base.billedAmount;
  }

  const billedAmount = billed ?? base.amount ?? 0;

  const outOfPocket =
    paid ??
    (insurance !== null && billedAmount > 0
      ? Math.max(0, Math.round((billedAmount - insurance) * 100) / 100)
      : copay ?? (base.outOfPocket > 0 ? base.outOfPocket : billedAmount));

  // Derive insurance covered automatically when billed > outOfPocket
  if ((insurance === null || insurance === 0) && billedAmount > 0 && outOfPocket >= 0 && billedAmount > outOfPocket) {
    insurance = Math.round((billedAmount - outOfPocket) * 100) / 100;
  }

  const providers =
    /Progyny|Alto(?:\s*Pharmacy)?|CVS(?:\s*Pharmacy)?|Walgreens|Duane\s*Reade|Mount\s*Sinai|NYU\s*Langone|Weill\s*Cornell|Quest\s*Diagnostics|Labcorp|RMA\s*of\s*New\s*York|CCRM|Columbia\s*Fertility|Freedom\s*Fertility|Anthem|Medicaid|Aetna|UnitedHealthcare|Cigna|Empire\s*BCBS/i;
  const known = raw.match(providers)?.[0] || filename.match(providers)?.[0];
  const physician = raw.match(/Physician\s*:\s*([^\n]+)/i)?.[1]?.trim();
  const vendor = known || physician || (base.title !== 'Dépense' ? base.title : 'Progyny');

  // Matches HCPCS codes (e.g., "J0725 : NOVAREL 5,000IU") and common fertility medications
  const jCodeLine = ls.find((s) => /\b[A-Z]\d{4}\s*[:\-]\s*[A-Z0-9]/i.test(s));
  const medLines = ls.filter(
    (s) =>
      /\b(?:[A-Z]\d{4}\s*[:\-]|RX|PRX|NOVAREL|GONAL|FOLLISTIM|MENOPUR|CETROTIDE|GANIRELIX|OVIDREL|LUPRON|PROGESTERONE|ESTRADIOL|ENDOMETRIN|CRINONE|LETROZOLE|CLOMID|METFORMIN|AMOXICILLIN|ULTRASOUND|SONOGRAM|LAB\s*TEST|MEDICATION|PRESCRIPTION)\b/i.test(
        s
      ) && !/RX\s*(BIN|PCN)|Statement\s*ID/i.test(s)
  );
  const medication = medLines.join('\n');

  const cleanService = jCodeLine
    ? jCodeLine.replace(/^\d{1,2}\/\d{1,2}\/\d{4}\s*/, '').replace(/\(?\$[\d.,()]+\)?.*$/, '').trim()
    : medication.split('\n')[0] || '';

  const service = raw.match(/(?:SERVICE|PROCEDURE|DESCRIPTION)\s*:\s*([^\n]+)/i)?.[1]?.trim();
  const description =
    (service && !/^Charges\b/i.test(service) ? service : '') ||
    cleanService ||
    (/PRX|\bRX\b|medication|prescription/i.test(raw + ' ' + filename) ? 'Medication / Rx' : '');

  const title = vendor && description ? `${vendor} — ${description}` : description || vendor || 'Dépense';

  const combined = `${raw} ${filename}`.toLowerCase();
  const category = /prx|\brx\b|j\d{4}|novarel|pharmacy|pharmacie|medication|prescription|gonal|menopur|progesterone|estradiol/.test(combined)
    ? 'Médicaments & Ordonnances'
    : /co[-\s]?pay|consultation|visit|office/.test(combined)
      ? 'Co-paiement & Consultations'
      : /progyny|hospital|clinic|ultrasound|lab|fertility|ivf|fiv|medical|bill|statement/.test(combined)
        ? 'Factures Médicales'
        : '';

  return {
    title,
    vendorName: physician && vendor !== physician ? `${vendor} (${physician})` : vendor,
    dateString: receiptDate(raw) || receiptDate(filename) || base.date,
    category,
    itemizedDetails: raw,
    medicationNames: cleanService || medication,
    copayAmount: copay,
    insuranceCovered: insurance,
    billedAmount,
    outOfPocket,
    taxAmount: amount(/\bTAX(?:ES)?\b\s*[:]?/i) ?? 0,
    totalAmount: outOfPocket ?? billedAmount ?? base.amount,
    notesSummary: '',
  };
}
