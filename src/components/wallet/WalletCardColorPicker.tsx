import { useLang, tr, localize } from "@/lib/i18n";
import { useState } from "react";
import { Check } from "lucide-react";
import { CARD_COLORS, cardGradientStyle } from "./cardColors";
export function WalletCardColorPicker({
  value,
  onChange,
}: {
  value: { colorHex: string; endHex: string };
  onChange: (value: { colorHex: string; endHex: string }) => void;
}) {
  useLang();
  const [category, setCategory] = useState("Dégradés");
  return (
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">
        {tr("Personnaliser la couleur")}</legend>
      <div className="flex flex-wrap gap-2">
        {["Dégradés", "Pastels", "Tons Précieux", "Neutres", "Roue & Hex"].map(
          (c) => (
            <button
              type="button"
              key={c}
              aria-pressed={category === c}
              onClick={() => setCategory(c)}
              className={`min-h-11 shrink-0 rounded-full px-3 text-xs ${category === c ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}
            >
              {localize(c)}
            </button>
          ),
        )}
      </div>
      {category === "Roue & Hex" ? (
        <div className="grid grid-cols-2 gap-3">
          {(["colorHex", "endHex"] as const).map((k) => (
            <label key={k} className="space-y-2 text-sm">
              <span>
                {localize(k === "colorHex" ? "Couleur principale" : "Fin du dégradé")}
              </span>
              <input
                type="color"
                className="h-11 w-full"
                value={
                  /^#[\da-f]{6}$/i.test(value[k]) ? value[k] : value.colorHex
                }
                onChange={(e) => onChange({ ...value, [k]: e.target.value })}
              />
              <input
                aria-label={localize(`${k} hexadécimal`)}
                className="h-11 w-full rounded-lg border border-border bg-background px-2"
                value={value[k]}
                onChange={(e) => onChange({ ...value, [k]: e.target.value })}
              />
            </label>
          ))}
          <label className="col-span-2 flex min-h-11 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={!!value.endHex}
              onChange={(e) =>
                onChange({
                  ...value,
                  endHex: e.target.checked ? value.colorHex : "",
                })
              }
            />
            {tr("Dégradé")}</label>
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2">
          {CARD_COLORS.filter((c) => c.category === category).map((c) => (
            <button
              type="button"
              key={c.id}
              aria-label={localize(c.label)}
              title={localize(c.label)}
              aria-pressed={
                value.colorHex === c.colorHex && value.endHex === c.endHex
              }
              onClick={() =>
                onChange({ colorHex: c.colorHex, endHex: c.endHex })
              }
              style={cardGradientStyle(c.colorHex, c.endHex)}
              className="flex min-h-14 items-center justify-center rounded-xl border border-border"
            >
              {localize(value.colorHex === c.colorHex && value.endHex === c.endHex && (
                <Check className="size-5" />
              ))}
            </button>
          ))}
        </div>
      )}
    </fieldset>
  );
}
