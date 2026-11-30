// App language (fr | en): device-local, broadcast with an "app-language-changed" event.
import { useSyncExternalStore } from "react";
import { EN } from "@/i18n/en";
import completeEnglish from "@/i18n/complete-en.json";

export type Lang = "fr" | "en";
export const LANG_KEY = "app_language_v1";
export const LANG_EVENT = "app-language-changed";

let current: Lang | null = null;

export function getLang(): Lang {
  if (typeof window === "undefined") return "fr";
  try { current = window.localStorage.getItem(LANG_KEY) === "en" ? "en" : "fr"; } catch { current ??= "fr"; }
  return current;
}

export function setLang(lang: Lang) {
  if (typeof window === "undefined") return;
  current = lang;
  try { window.localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event(LANG_EVENT));
}

function subscribe(cb: () => void) {
  const notify = () => { document.documentElement.lang = getLang(); cb(); };
  const onStorage = (e: StorageEvent) => { if (e.key === LANG_KEY) { current = null; notify(); } };
  window.addEventListener(LANG_EVENT, notify);
  window.addEventListener("storage", onStorage);
  return () => { window.removeEventListener(LANG_EVENT, notify); window.removeEventListener("storage", onStorage); };
}

/** Subscribes the component to language changes. */
export function useLang(): Lang {
  return useSyncExternalStore(subscribe, getLang, () => "fr");
}

const dictionary: Record<string, string> = { ...EN, ...completeEnglish };
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
const folded = new Map(Object.entries(dictionary).map(([fr, en]) => [normalize(fr).toLocaleLowerCase("fr"), en]));
const escapeRegex = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const patterns = Object.entries(dictionary).filter(([key]) => /\{\d+\}/.test(key) && /[A-Za-zÀ-ÿ]/.test(key.replace(/\{\d+\}/g, ""))).map(([key, english]) => {
  const slots: string[] = [];
  const pieces = normalize(key).split(/(\{\d+\})/);
  const source = pieces.map(piece => {
    if (/^\{\d+\}$/.test(piece)) { slots.push(piece); return "(.+?)"; }
    return escapeRegex(piece);
  }).join("");
  return { regex: new RegExp(`^${source}$`, "i"), english, slots, specificity: key.replace(/\{\d+\}/g, "").length };
}).sort((a, b) => b.specificity - a.specificity);

function translate(text: string, depth = 0): string {
  const normalized = normalize(text);
  const exact = dictionary[text] ?? dictionary[normalized] ?? folded.get(normalized.toLocaleLowerCase("fr"));
  if (exact !== undefined) return exact;
  if (depth < 4) {
    for (const { regex, english, slots } of patterns) {
      const match = regex.exec(normalized);
      if (!match) continue;
      return english.replace(/\{\d+\}/g, slot => {
        const value = match[slots.indexOf(slot) + 1];
        return value === undefined ? slot : translate(value, depth + 1);
      });
    }
    // Lists and composed labels keep their separators and user-entered content.
    if (/\n| · | • | \/ /.test(text)) return text.split(/(\n| · | • | \/ )/).map(part => translate(part, depth + 1)).join("");
    if (text.startsWith("• ")) return `• ${translate(text.slice(2), depth + 1)}`;
  }
  return text;
}

/** Translate display text only; stored category identifiers and user content remain unchanged. */
export function tr(fr: string, en?: string): string {
  if (getLang() !== "en") return fr;
  const translated = en ?? translate(fr);
  if (translated === fr) return fr;
  return `${fr.match(/^\s*/)?.[0] ?? ""}${translated.trim()}${fr.match(/\s*$/)?.[0] ?? ""}`;
}

/** Localize rendered strings without changing numbers, elements, or stored form values. */
export function localize<T>(value: T): T {
  if (typeof value === "string") return tr(value) as T;
  if (Array.isArray(value)) return value.map(item => localize(item)) as T;
  return value;
}

export const appLocale = () => getLang() === "en" ? "en-US" : "fr-FR";

export const speechLang = () => (getLang() === "en" ? "en-US" : "fr-FR");
