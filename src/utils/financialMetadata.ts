const marker = '\n[F&B medical v1]';
export type FinancialDetails = { deductibleApplied?: number; billed: number | null; covered: number | null; insurer: string; memberId: string; group: string; walletId: string };
export function readFinancial(notes: string | null): { notes: string; details: FinancialDetails } {
  const [text = '', json] = (notes || '').split(marker);
  const empty: FinancialDetails = { billed: null, covered: null, insurer: '', memberId: '', group: '', walletId: '' };
  if (!json) return { notes: text, details: empty };
  try { const d = JSON.parse(json) as FinancialDetails; return { notes: text, details: { ...empty, ...d } }; } catch { return { notes: notes || '', details: empty }; }
}
export function writeFinancial(notes: string, details: FinancialDetails) { return notes + marker + JSON.stringify(details); }
export function csvCell(value: unknown) { let s = String(value ?? ''); if (/^[=+@\-\t\r]/.test(s)) s = "'" + s; return '"' + s.replace(/"/g,'""') + '"'; }
