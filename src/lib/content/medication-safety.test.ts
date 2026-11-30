import { describe, expect, it } from "vitest";
import { filterSafetyEntries, LOW_DOSE_ASPIRIN_RANGE, safetyEntries, safetySummaryLines } from "./medication-safety";

describe("offline medication safety rules", () => {
  it("distinguishes prescribed low-dose aspirin 75–160 mg from avoid-tier high-dose aspirin", () => {
    expect(LOW_DOSE_ASPIRIN_RANGE).toEqual({ minMg: 75, maxMg: 160 });
    expect(safetyEntries.find(item => item.id === "aspirin-low")?.tier).toBe("caution");
    expect(safetyEntries.find(item => item.id === "aspirin-high")?.tier).toBe("avoid");
  });
  it("does not label letrozole safe in an established pregnancy", () => {
    expect(safetyEntries.find(item => item.id === "letrozole")?.tier).toBe("avoid");
  });
  it("searches US and French medication aliases offline without accents", () => {
    for (const alias of ["Doliprane", "Tylenol", "paracetamol"]) {
      expect(filterSafetyEntries("medications", alias, "all").map(item => item.id)).toContain("paracetamol");
    }
    expect(filterSafetyEntries("medications", "Provames", "caution").map(item => item.id)).toEqual(["estradiol"]);
    expect(filterSafetyEntries("medications", "Advil", "safe")).toEqual([]);
  });
  it("keeps guide results separate from medication results", () => {
    expect(filterSafetyEntries("guide", "retinol", "avoid").map(item => item.id)).toEqual(["retinoids"]);
    expect(filterSafetyEntries("medications", "retinol", "all").every(item => item.section === "medications")).toBe(true);
  });
  it("exports every medication and guide topic regardless of active UI filters", () => {
    for (const lang of ["fr", "en"] as const) {
      const lines = safetySummaryLines(lang).join("\n");
      for (const item of safetyEntries) expect(lines).toContain(item.names);
    }
  });
});