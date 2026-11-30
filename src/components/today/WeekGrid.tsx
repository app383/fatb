import { useLang, localize, tr } from "@/lib/i18n";
// Week selector S1–S42 grouped by trimester, fully visible (wrapped, no horizontal scroll).
import { cn } from "@/lib/utils";

const GROUPS: [string, number, number][] = [["T1", 1, 13], ["T2", 14, 27], ["T3", 28, 42]];
export function WeekGrid({ value, onChange, current, marked, max = 42 }: { value: number; onChange: (w: number) => void; current?: number; marked?: Set<number>; max?: number }) {
  useLang();
  return (
    <div className="space-y-2">
      {GROUPS.map(([label, from, to]) => (
        <div key={label} className="flex items-start gap-2">
          <span className="mt-1.5 w-6 shrink-0 text-xs font-bold text-muted-foreground">{localize(label)}</span>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: Math.min(to, max) - from + 1 }, (_, i) => from + i).map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => onChange(w)}
                aria-pressed={w === value}
                className={cn(
                  "relative min-w-9 rounded-lg border px-1.5 py-1 text-xs tabular-nums transition",
                  w === value ? "border-primary bg-primary text-primary-foreground" : "border-border bg-background hover:bg-accent",
                  w === current && w !== value && "border-primary",
                )}
              >
                {tr("S")}{localize(w)}
                {localize(marked?.has(w) && <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-[#C9A15B]" aria-label={tr("photo enregistrée")} />)}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
