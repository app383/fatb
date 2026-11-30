import { describe, it, expect } from "vitest";
import { searchDocs, type SearchDoc } from "./smart-search";
const docs: SearchDoc[] = [
  { id: "1", kind: "contact", title: "Dr Martin", body: "Gynécologue Clinique Bleue", to: "/contacts" },
  { id: "2", kind: "safety", title: "Paracetamol", body: "Douleur fièvre", to: "/medication-safety" },
  { id: "3", kind: "note", title: "Courses", body: "lait couches", to: "/journal" },
];
describe("smart search", () => {
  it("ignores accents", () => expect(searchDocs("gynecologue", docs)[0]?.id).toBe("1"));
  it("tolerates one typo", () => expect(searchDocs("paracetmol", docs)[0]?.id).toBe("2"));
  it("finds nothing for unrelated words", () => expect(searchDocs("voiture", docs)).toHaveLength(0));
  it("ranks title matches above body matches", () => expect(searchDocs("courses lait", docs)[0]?.id).toBe("3"));
  it("finds a long name with two typos", () => expect(searchDocs("walgren", [{ id: "w", kind: "contact", title: "Walgreens Pharmacy", body: "", to: "/journal" }])[0]?.id).toBe("w"));
  it("does not match short words inside other words", () => expect(searchDocs("rma", [{ id: "p", kind: "contact", title: "Walgreens", body: "pharmacy", to: "/journal" }])).toHaveLength(0));
});
