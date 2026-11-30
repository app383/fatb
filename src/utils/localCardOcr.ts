import { parseCardData } from './localOcrParser';

/** Validate calendar dates before exposing them to date inputs. */
function cardDate(raw: string, european = false): string {
  const cleaned = raw.replace(/\s*([/.\-])\s*/g, '$1').trim();
  const iso = cleaned.match(/\b(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})\b/);
  const parts = cleaned.match(/\b(\d{1,2})[-/.](\d{1,2})[-/.](\d{2}|\d{4})\b/);
  let year: number, month: number, day: number;
  if (iso?.[1] && iso[2] && iso[3]) {
    year = Number(iso[1]); month = Number(iso[2]); day = Number(iso[3]);
  } else if (parts?.[1] && parts[2] && parts[3]) {
    const a = Number(parts[1]), b = Number(parts[2]);
    const dayFirst = a > 12 || (b <= 12 && (european || cleaned.includes('.')));
    day = dayFirst ? a : b; month = dayFirst ? b : a;
    year = parts[3].length === 2 ? Number(parts[3]) + (Number(parts[3]) > 30 ? 1900 : 2000) : Number(parts[3]);
  } else return '';
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
    ? `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
}

// Receipt callers retain US ordering; ID parsing chooses ordering from document context.
export function usDate(raw: string): string { return cardDate(raw); }

/** Merge each scanned field independently; never replace an existing manual value. */
export function fillEmptyCardFields<T extends { notes: string }>(current: T, detected: Partial<Record<keyof T, string>>): T {
  const next = { ...current };
  for (const key of Object.keys(detected) as Array<keyof T>) {
    if (key === 'notes') continue;
    const value = detected[key];
    if (value && typeof current[key] === 'string' && !(current[key] as string).trim()) {
      Object.assign(next, { [key]: value });
    }
  }
  let notes = current.notes;
  for (const line of (detected.notes ?? '').split('\n')) {
    const match = line.match(/^([A-Za-z]+):\s*(.+)$/);
    if (!match?.[1] || !match[2]) continue;
    const re = new RegExp(`^${match[1]}: ?(.*)$`, 'm');
    const existing = notes.match(re);
    if (existing?.[1]?.trim()) continue;
    notes = existing ? notes.replace(re, () => line) : [notes, line].filter(Boolean).join('\n');
  }
  return { ...next, notes };
}

export function parseLocalCard(raw: string, forceId = false) {
  raw = raw.normalize('NFC').replace(/\r\n?/g, '\n');
  const base = parseCardData(raw);
  const grab = (re: RegExp) => raw.match(re)?.[1]?.trim() ?? '';
  const nyDetected = /NEW\s*YORK/i.test(raw);
  const passport = /PASSPORT|PASSEPORT|P<[A-Z]{3}/i.test(raw);
  const foreignId = /CARTE\s*NATIONALE|IDENTIT[EÉ]|R[EÉ]PUBLIQUE|NATIONAL\s*(?:ID|IDENTITY)/i.test(raw);
  const usAddress = /\b(?:AL|AK|AZ|AR|CA|CO|CT|DE|DC|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY)\s+\d{5}(?:-\d{4})?\b/i;
  const usDocument = nyDetected || /\bUSA\b|UNITED\s*STATES/i.test(raw) || usAddress.test(raw);
  const id = forceId || nyDetected || foreignId || passport || /IDENTIFICATION\s*CARD|DRIVER\s*LICEN[CS]E/i.test(raw);
  const french = /PR[EÉ]NOM|NAISSANCE|N[EÉ](?:\(E\)|E)?\s+LE|D[EÉ]LIVR|VALABLE|PASSEPORT|IDENTIT[EÉ]/i.test(raw);
  const european = french || !usDocument;
  const labeled = (label: string) => grab(new RegExp(`(?:^|\\n)[ \t]*(?:${label})(?=[ \t:#.]|\\n|$)[ \t]*[:#.]?[ \t]*(?:\\n[ \t]*)?([^\\n]+)`, 'i'));
  const date = (label: string) => {
    const match = raw.match(new RegExp(`(?:^|[^A-ZÀ-ÖØ-Ý])(?:${label})\\s*[:.#]?\\s*(\\d{1,4}\\s*[-/.]\\s*\\d{1,2}\\s*[-/.]\\s*(?:\\d{4}|\\d{2}))\\b`, 'i'));
    return match?.[1] ? cardDate(match[1], european) : '';
  };

  const numberLabel = '(?:PASSPORT|PASSEPORT|DOCUMENT|CARTE(?: D[’\']IDENTIT[EÉ])?|CNI|NATIONAL ID|IDENTITY|CLIENT ID|ID|LIC(?:EN[CS]E)?|PERMIS)(?:[ \t]*(?:NO\\.?|NUMBER|NUM[EÉ]RO|N[°º]|#))?|(?:NUM[EÉ]RO|NUMBER|N[°º]|NO\\.?)[ \t]*(?:(?:DU|DE LA)[ \t]*)?(?:PASSEPORT|DOCUMENT|CARTE|CNI|D[’\']IDENTIT[EÉ])?';
  const labeledNumber = grab(new RegExp(`(?:^|\\n)[ \t]*(?:${numberLabel})(?=[ \t:#.]|\\n|$)[ \t]*[:#.]?[ \t]*(?:\\n[ \t]*)?((?=[^\\n]*[0-9])[A-Z0-9][A-Z0-9 \t-]{4,24})(?=\\n|$)`, 'i'));
  const standalone = grab(/\b(\d{12})\b/) || grab(/\b(\d{3}[ -]\d{3}[ -]\d{3})\b/) || grab(/\b(\d{9})\b/);
  const idNumber = (labeledNumber || standalone).replace(/\s/g, '').toUpperCase();
  const memberId = /^\d{9}$/.test(idNumber) ? idNumber.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3') : idNumber;

  const surnameLabels = 'LAST\\s*NAME|SURNAME|NOM(?:[ \t]+DE[ \t]+FAMILLE)?|LN|1';
  const givenLabels = 'FIRST\\s*NAME|GIVEN\\s*NAMES?|PR[EÉ]NOM(?:S|\\(S\\))?|FN|2';
  const fullLabels = 'FULL[ \t]+NAME|NAME';
  const cleanName = (value: string) => value
    .replace(new RegExp(`^(?:(?:${surnameLabels}|${givenLabels}|${fullLabels})(?=[ \t:.]|$)[ \t]*[:.]?[ \t]*)+`, 'i'), '')
    .replace(/\s+/g, ' ').trim();
  const last = cleanName(labeled(surnameLabels));
  const first = cleanName(labeled(givenLabels));
  const ls = raw.split('\n').map(s => s.trim()).filter(Boolean);
  const upperLineName = ls.find(s => /^[\p{Lu}][\p{Lu} '\-]{4,40}$/u.test(s) &&
    !/PASSPORT|PASSEPORT|R[EÉ]PUBLIQUE|NATIONAL|NEW\s*YORK|STATE|CARD|LICEN[CS]E|USA|IDENTIFICATION|IDENTIT[EÉ]|CLASS|ENDORSE|RESTR|DONOR|SEX|HGT|EYES|FRANCE|RUE|AVENUE|BOULEVARD|ADDRESS|ADRESSE|NAISSANCE|D[EÉ]LIVR|VALABLE/.test(s));
  const name = [first, last].filter(Boolean).join(' ') || cleanName(labeled(fullLabels)) || cleanName(upperLineName || base.holderName);

  const dob = date('DATE[ \t]+DE[ \t]+NAISSANCE|N[EÉ](?:\\(E\\)|E)?[ \t]+LE|DOB|DATE[ \t]+OF[ \t]+BIRTH|BIRTH');
  const exp = date('VALABLE[ \t]+JUSQU[’\']?(?:AU|[ÀA])|EXPIRE[ \t]+LE|DATE[ \t]+D[’\']EXPIRATION|EXP(?:IRES|IRATION)?|VALID[ \t]+(?:THRU|UNTIL)');
  const iss = date('D[EÉ]LIVR[EÉ]E?[ \t]+LE|DATE[ \t]+DE[ \t]+D[EÉ]LIVRANCE|ISS(?:UED)?|DATE[ \t]+OF[ \t]+ISSUE');
  const street = /\b(?:RUE|AVENUE|BOULEVARD|ALL[EÉ]E|PLACE|IMPASSE|CHEMIN)\b|^\d+\s+.*\b(?:ST|STREET|AVE|RD|ROAD|BLVD|DR|DRIVE|LANE|LN|PKWY|PL|CT|WAY|APT)\b/i;
  const postal = /^(?:[A-Z]{1,2}-)?\d{5}\s+[\p{L}][\p{L} '\-]+$/u;
  const addressLines = ls.filter(s => street.test(s) || usAddress.test(s) || postal.test(s));
  const explicitAddress = labeled('ADRESSE|ADDRESS');
  if (explicitAddress && !addressLines.includes(explicitAddress)) addressLines.unshift(explicitAddress);
  const address = [...new Set(addressLines.map(s => s.replace(/^(?:ADRESSE|ADDRESS)\s*[:.]?\s*/i, '')))].join(', ');
  const insurer = raw.match(/Progyny|Anthem|Medicaid|Aetna|United\s*Healthcare|Cigna|Empire\s*(?:BCBS|Blue\s*Cross)|Fidelis|Healthfirst|MetroPlus|Oscar|EmblemHealth/i)?.[0] || '';

  return {
    ...base,
    title: id ? nyDetected ? 'New York State ID' : passport ? 'Passeport' : "Carte d'identité" : insurer || base.title,
    category: id ? ('ID_CARD' as const) : insurer ? ('INSURANCE' as const) : base.category,
    holderName: id ? name : base.holderName,
    memberId: id ? memberId : base.memberId,
    expirationDate: id ? exp : exp || base.expirationDate,
    dateOfBirth: id ? dob : '',
    issueDate: id ? iss : '',
    address: id ? address : '',
    sex: grab(/\bSEX\s*[:]?\s*([MFX])\b/i),
    height: grab(/\bHGT\s*[:]?\s*([0-9'"\- ]{3,10})/i),
    eyeColor: grab(/\bEYES\s*[:]?\s*([A-Z]{2,5})\b/i),
    discriminator: labeled('DD'),
    rxBin: grab(/\bRx\s*BIN\s*[:#]?\s*(\d{6})\b/i),
    rxPcn: grab(/\bRx\s*PCN\s*[:#]?\s*([A-Z0-9-]+)/i),
    planName: labeled('PLAN(?: NAME)?'),
    phone: grab(/(?:CUSTOMER SERVICE|MEMBER SERVICES|PHONE|TEL)[^\d\n]*(\(?\d{3}\)?[ .-]?\d{3}[ .-]?\d{4})/i),
  };
}

export function expiresWithin30Days(exp: string, now: Date): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(exp)) return false;
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const days = (new Date(`${exp}T00:00:00`).getTime() - start.getTime()) / 86400000;
  return days >= 0 && days <= 30;
}
