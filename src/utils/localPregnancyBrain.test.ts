import { describe, it, expect } from "vitest";
import { answer, detectIntent } from "./localPregnancyBrain";
const ctx = { week: 8, momName: "Fatou", dadName: "Bala", nextStep: null, contacts: [{ name: "Dr Diallo", type: "Gynécologue", phone: "0600", clinic: "" }], notesCount: 0 };
describe("local assistant", () => {
  it("detects intents in French and English", () => {
    expect(detectIntent("Qu'est-ce que je mets dans la valise ?")).toBe("bag");
    expect(detectIntent("progesterone dose")).toBe("ivf");
    expect(detectIntent("what can I eat")).toBe("nutrition");
  });
  it("symptom answers point to the saved gynecologist", () => {
    expect(answer("nausées", ctx).text).toContain("Dr Diallo");
  });
});
