import { act, fireEvent, render, screen, cleanup } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useState } from "react";
import { appLocale, getLang, LANG_EVENT, LANG_KEY, setLang, speechLang, useLang } from "./i18n";
import { createRecognizer } from "@/utils/notebookVoiceStorage";

afterEach(() => { cleanup(); setLang("fr"); });

describe("instant device-local language changes", () => {
  it("rerenders multiple consumers without discarding a draft", () => {
    function Consumer({ id }: { id: string }) {
      const lang = useLang();
      const [draft, setDraft] = useState("");
      return <input aria-label={id} data-language={lang} value={draft} onChange={event => setDraft(event.target.value)} />;
    }
    setLang("fr");
    render(<><Consumer id="header" /><Consumer id="editor" /></>);
    fireEvent.change(screen.getByLabelText("editor"), { target: { value: "appointment question" } });
    act(() => setLang("en"));
    expect(screen.getByLabelText("header").getAttribute("data-language")).toBe("en");
    expect(screen.getByLabelText("editor")).toHaveValue("appointment question");
    expect(localStorage.getItem(LANG_KEY)).toBe("en");
  });

  it("reads an externally updated saved language when the named event fires", () => {
    setLang("fr");
    localStorage.setItem(LANG_KEY, "en");
    window.dispatchEvent(new Event(LANG_EVENT));
    expect(getLang()).toBe("en");
  });

  it("uses en-US for dates and browser dictation in English mode", () => {
    setLang("en");
    expect(appLocale()).toBe("en-US");
    expect(speechLang()).toBe("en-US");
    class Recognizer { lang = ""; }
    Object.defineProperty(window, "SpeechRecognition", { configurable: true, value: Recognizer });
    expect(createRecognizer()?.lang).toBe("en-US");
    Reflect.deleteProperty(window, "SpeechRecognition");
  });
});