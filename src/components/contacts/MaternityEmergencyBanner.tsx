// "Urgence Maternité" quick bar: shown from week 28 to 42, or anytime when previewed/pinned.
import { useCallback, useSyncExternalStore } from "react";
import { Phone, MapPin } from "lucide-react";
import { useRows } from "@/lib/db";
import { usePregnancy } from "@/hooks/use-profile";
import { categoryOfType, mapsUrl, telUrl } from "./contactCategories";
import { tr, useLang, localize } from "@/lib/i18n";

const KEY = "lovable_emergency_preview_v1";
const EVT = "emergency-preview-changed";
const sub = (cb: () => void) => { window.addEventListener(EVT, cb); return () => window.removeEventListener(EVT, cb); };
export function useEmergencyPreview(): [boolean, (v: boolean) => void] {
  const v = useSyncExternalStore(sub, () => localStorage.getItem(KEY) === "1", () => false);
  const set = useCallback((next: boolean) => { localStorage.setItem(KEY, next ? "1" : "0"); window.dispatchEvent(new Event(EVT)); }, []);
  return [v, set];
}
export const showEmergencyForWeek = (week: number) => week >= 28 && week <= 42;

export function MaternityEmergencyBanner() {
  useLang();
  const { week } = usePregnancy();
  const [preview] = useEmergencyPreview();
  const rows = useRows("medical_contacts", { orderBy: "name", ascending: true });
  if (!showEmergencyForWeek(week) && !preview) return null;
  const all = rows.data ?? [];
  const pick = (cat: "clinique" | "gyneco") => {
    const of = all.filter((c) => categoryOfType(c.type) === cat);
    return of.find((c) => c.pinned) ?? of[0];
  };
  const items = [pick("clinique"), pick("gyneco")].filter((c): c is NonNullable<typeof c> => !!c);
  return (
    <section aria-label={tr("Urgence Maternité")} className="rounded-2xl border border-[#C9A15B]/60 bg-[#FBF6EC] p-3 text-[#2B2110] shadow-sm">
      <p className="text-xs font-bold tracking-wide text-[#8A6A2E]">{tr("🚨 Urgence Maternité · 3e Trimestre")}</p>
      {items.length === 0 ? (
        <a href="#carnet-contacts" className="mt-2 inline-block rounded-full bg-[#C9A15B] px-4 py-1.5 text-sm font-semibold text-[#2B2110]">{tr("Configurer ma Maternité & Gynéco")}</a>
      ) : (
        <div className="mt-2 space-y-2">
          {items.map((c) => (
            <div key={c.id} className="flex flex-wrap items-center gap-2">
              <span className="min-w-0 flex-1 truncate text-sm font-semibold">{tr(c.name)}</span>
              {localize(c.phone && <a href={telUrl(c.phone)} className="inline-flex items-center gap-1 rounded-full bg-[#C9A15B] px-3 py-1 text-xs font-semibold"><Phone className="size-3.5" />{tr("Appeler")}</a>)}
              {localize(c.address && <a href={mapsUrl(c.address)} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 rounded-full border border-[#C9A15B] px-3 py-1 text-xs font-semibold"><MapPin className="size-3.5" />{tr("Itinéraire")}</a>)}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
