import { describe, it, expect } from "vitest";
import { parseReceiptData, parseCardData, parseBusinessCardData, normalizeDate } from "./localOcrParser";

describe("parseReceiptData", () => {
  it("prefers Total TTC with comma decimals", () => {
    const r = parseReceiptData("PHARMACIE DU CENTRE\n12/03/2026\nSous-total 10,00\nTotal TTC 12,50 €");
    expect(r.amount).toBe(12.5);
    expect(r.date).toBe("2026-03-12");
    expect(r.title).toBe("PHARMACIE DU CENTRE");
  });
  it("reads Amount Due with dot decimals and ISO date", () => {
    const r = parseReceiptData("Baby Store\n2026-05-01\nAmount Due $45.99");
    expect(r.amount).toBe(45.99);
    expect(r.date).toBe("2026-05-01");
  });
});

describe("normalizeDate", () => {
  it("converts DD-MM-YYYY", () => expect(normalizeDate("05-07-2026")).toBe("2026-07-05"));
});

describe("parseCardData", () => {
  it("detects a mutuelle with member number", () => {
    const c = parseCardData("MUTUELLE GENERALE\nN° adhérent : 123456789\nNom: Fatou Diallo\nValable jusqu'au 31/12/2026");
    expect(c.category).toBe("MUTUAL");
    expect(c.memberId).toBe("123456789");
    expect(c.expirationDate).toBe("2026-12-31");
  });
});

describe("parseBusinessCardData", () => {
  it("detects a gynecologist with phone and email", () => {
    const b = parseBusinessCardData("Dr Marie Dupont\nGynécologue Obstétricien\nClinique des Lilas\n12 rue de Paris\n75010 Paris\n01 42 00 00 00\nmarie@clinique.fr");
    expect(b.name).toBe("Dr Marie Dupont");
    expect(b.specialtyCategory).toBe("gyneco");
    expect(b.phone.replace(/\D/g, "")).toBe("0142000000");
    expect(b.email).toBe("marie@clinique.fr");
    expect(b.address).toBe("75010 Paris");
  });
  it("detects a pharmacy", () => expect(parseBusinessCardData("Pharmacie du Marché").specialtyCategory).toBe("pharmacie"));
});
