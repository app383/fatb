import { useLang, localize, tr } from "@/lib/i18n";
// Wallet stack helpers: device-local card order, ID grouping, visual barcode, quick-add categories.
import { useCallback, useMemo, useSyncExternalStore, useEffect, useRef } from "react";

export const QUICK_ADD = [
  ["ID_CARD", "+ Carte d'identité"],
  ["INSURANCE", "+ Assurance Santé"],
  ["MUTUAL", "+ Mutuelle"],
  ["MEMBERSHIP", "+ Adhésion / Pass"],
] as const;
const TYPE_LABELS: Record<string, string> = { ID_CARD: "Carte d'identité", HEALTH_INSURANCE: "Assurance Santé", SUPPLEMENTAL_INSURANCE: "Mutuelle", MEMBERSHIP_PASS: "Adhésion / Pass", INSURANCE: "Assurance Santé", MUTUAL: "Mutuelle", MEMBERSHIP: "Adhésion / Pass", VITAL: "Carte Vitale", BLOOD_TYPE: "Groupe sanguin", MEDICAL_REPORT: "Compte-rendu" };
export const typeLabel = (t: string) => { const key = t.trim().toUpperCase(); const en: Record<string,string> = { ID_CARD: 'ID Card', INSURANCE: 'Health Insurance', HEALTH_INSURANCE: 'Health Insurance', MUTUAL: 'Supplemental Insurance', SUPPLEMENTAL_INSURANCE: 'Supplemental Insurance', MEMBERSHIP: 'Membership / Pass', MEMBERSHIP_PASS: 'Membership / Pass' }; return tr(TYPE_LABELS[key] ?? t, en[key]); };

export function formatId(id: string, grouped: boolean) {
  const raw = id.replace(/\s+/g, "");
  return grouped ? raw.replace(/(.{4})(?=.)/g, "$1 ") : raw;
}

const KEY = "lovable_pass_wallet_v1";
const EVT = "wallet-order-changed";
const sub = (cb: () => void) => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); };
export function useWalletOrder<T extends { id: string }>(rows: T[]): [T[], (id: string, dir: -1 | 1) => void] {
  const raw = useSyncExternalStore(sub, () => localStorage.getItem(KEY) ?? "[]", () => "[]");
  const order = useMemo(() => { try { return JSON.parse(raw) as string[]; } catch { return []; } }, [raw]);
  const ordered = useMemo(() => {
    const pos = (id: string) => { const i = order.indexOf(id); return i === -1 ? Number.MAX_SAFE_INTEGER : i; };
    return [...rows].sort((a, b) => pos(a.id) - pos(b.id));
  }, [rows, order]);
  const move = useCallback((id: string, dir: -1 | 1) => {
    const ids = ordered.map((r) => r.id);
    const i = ids.indexOf(id), j = i + dir;
    if (i < 0 || j < 0 || j >= ids.length) return;
    [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    localStorage.setItem(KEY, JSON.stringify(ids));
    window.dispatchEvent(new Event(EVT));
  }, [ordered]);
  return [ordered, move];
}

/** Standard CODE128 encoding, not a replacement for a government PDF417 barcode. */
export function Barcode({ value }: { value: string }) {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => { let cancelled=false; void import("jsbarcode").then(({default: encode})=>{ if(cancelled || !ref.current) return; try { encode(ref.current,value,{format:"CODE128",displayValue:false,height:50,margin:8}); } catch { ref.current.replaceChildren(); } }); return ()=>{cancelled=true;}; },[value]);
  return <div className="rounded-lg bg-background p-2"><svg ref={ref} className="h-16 w-full" role="img" aria-label="CODE128"/><p className="break-all text-center font-mono text-xs text-foreground">{value}</p></div>;
}
