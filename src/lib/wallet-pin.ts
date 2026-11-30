export const WALLET_PIN_KEY = 'lovable_wallet_id_pin_v1';
export const DEFAULT_WALLET_PIN = '8888';
export const WALLET_UNLOCK_MS = 120_000;
export const isIdCard = (type: string) => type.trim().toUpperCase() === 'ID_CARD';
export function readWalletPin(): string {
  if (typeof window === 'undefined') return DEFAULT_WALLET_PIN;
  const saved = localStorage.getItem(WALLET_PIN_KEY);
  if (saved && /^\d{4}$/.test(saved)) return saved;
  localStorage.setItem(WALLET_PIN_KEY, DEFAULT_WALLET_PIN);
  return DEFAULT_WALLET_PIN;
}
export function verifyWalletPin(value: string): boolean { return /^\d{4}$/.test(value) && value === readWalletPin(); }
export function changeWalletPin(current: string, next: string): boolean {
  if (typeof window === 'undefined' || !verifyWalletPin(current) || !/^\d{4}$/.test(next)) return false;
  localStorage.setItem(WALLET_PIN_KEY, next);
  window.dispatchEvent(new Event('wallet-pin-changed'));
  return true;
}
