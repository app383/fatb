import { describe, it, expect } from "vitest";
import { tr, setLang, getLang, LANG_KEY } from "./i18n";
describe("language switch", () => {
  it("translates, persists and broadcasts", () => {
    let fired = 0; window.addEventListener("app-language-changed", () => fired++);
    setLang("en");
    expect(getLang()).toBe("en");
    expect(localStorage.getItem(LANG_KEY)).toBe("en");
    expect(fired).toBe(1);
    expect(tr("Accueil")).toBe("Home");
    expect(tr("JOURS")).toBe("DAYS");
    setLang("fr");
    expect(tr("Accueil")).toBe("Accueil");
  });
});
