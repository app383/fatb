// App lock PIN (4 digits). Like the original app, the PIN is device-local: stored hashed in this browser.
const KEY = "mb_pin_hash";
const UNLOCK_KEY = "mb_pin_unlocked";

async function sha256(text: string) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

export const isValidPin = (pin: string) => /^\d{4}$/.test(pin);
export const isPinEnabled = () => typeof window !== "undefined" && !!localStorage.getItem(KEY);
export const isUnlocked = () => typeof window !== "undefined" && sessionStorage.getItem(UNLOCK_KEY) === "1";
export const markUnlocked = () => sessionStorage.setItem(UNLOCK_KEY, "1");

export async function setPin(pin: string) {
  if (!isValidPin(pin)) throw new Error("Le code PIN doit contenir 4 chiffres");
  localStorage.setItem(KEY, await sha256("mb:" + pin));
  markUnlocked();
}

export function clearPin() {
  localStorage.removeItem(KEY);
  sessionStorage.removeItem(UNLOCK_KEY);
}

export async function checkPin(pin: string) {
  const stored = localStorage.getItem(KEY);
  return !!stored && stored === (await sha256("mb:" + pin));
}
