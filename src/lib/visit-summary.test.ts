import { describe, it, expect } from "vitest";
import { filterLogsByRange, visitStats } from "./visit-summary";
const mk = (entry_date: string, p: Record<string, unknown> = {}) => ({ entry_date, blood_pressure: "", weight_kg: 0, water_glasses: 0, symptoms: "", mood: "", notes: "", ...p }) as never;
describe("visit summary", () => {
  const logs = [mk("2026-11-24"), mk("2026-11-11"), mk("2026-11-10"), mk("2026-10-26"), mk("2026-10-25")];
  it("last 14 days includes today and 13 days back", () => {
    expect(filterLogsByRange(logs, 14, "2026-11-24").map((l: { entry_date: string }) => l.entry_date)).toEqual(["2026-11-11", "2026-11-24"]);
  });
  it("last 30 days", () => { expect(filterLogsByRange(logs, 30, "2026-11-24")).toHaveLength(4); });
  it("all entries", () => { expect(filterLogsByRange(logs, "all", "2026-11-24")).toHaveLength(5); });
  it("stats", () => {
    const s = visitStats([mk("a", { weight_kg: 60, water_glasses: 4, symptoms: "Fatigue, Insomnie", blood_pressure: "110/70" }), mk("b", { weight_kg: 61.5, water_glasses: 8, symptoms: "Fatigue" })]);
    expect(s).toMatchObject({ latestBp: "110/70", latestWeight: 61.5, weightChange: 1.5, avgWater: 6 });
    expect(s.topSymptoms[0]).toBe("Fatigue (2)");
  });
});
