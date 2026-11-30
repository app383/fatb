import { describe, expect, it } from "vitest";
import { JOURNAL_CARE_GUIDES } from "./journal-care-guides";

const lines = (id: string) => JOURNAL_CARE_GUIDES.find(guide => guide.id === id)?.lines.map(line => line.EN) ?? [];
describe("supplied Journal reference values", () => {
  it("keeps the supplied transfer, due date and equivalent LMP", () => {
    expect(lines("ivf-profile")).toEqual(["IVF Transfer Date: Nov 18, 2026 (Day-5 Euploid Blastocyst)", "EDD: Aug 6, 2027", "Equivalent LMP: Oct 30, 2026"]);
  });
  it("keeps both supplied Estrace times and 2 mg doses", () => {
    expect(lines("daily-medications").slice(0, 2)).toEqual(["8:00 AM: Estrace 2 mg (1 tab) + Prenatal Vitamin (400+ mcg folic acid)", "8:00 PM: Estrace 2 mg (1 tab)"]);
  });
  it("keeps the PIO dose, route and clinician-controlled stop instruction", () => {
    expect(lines("daily-medications")[2]).toBe("Nightly (Fixed Time): Progesterone in Oil (PIO) 1 mL (50 mg) IM (alternate Left/Right glute). Never stop/change doses until Dr. Brauer gives weaning dates.");
  });
  it("keeps supplied nutritional quantities", () => {
    const nutrition = lines("nutrition-hydration");
    expect(nutrition[0]).toContain("Folate (400–600 mcg)");
    expect(nutrition[1]).toContain("Iron (27 mg)");
    expect(nutrition[2]).toContain("Protein (70–100 g/day)");
    expect(nutrition[3]).toContain("8–10 glasses water/day");
    expect(nutrition[3]).toContain("small snacks every 2–3h");
  });
});