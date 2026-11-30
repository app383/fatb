// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { changeWalletPin, DEFAULT_WALLET_PIN, isIdCard, readWalletPin, verifyWalletPin, WALLET_PIN_KEY, WALLET_UNLOCK_MS } from './wallet-pin';
import { WALLET_PHOTO_MAX_WIDTH, WALLET_PHOTO_QUALITY } from '@/utils/localOcrParser';
beforeEach(() => localStorage.clear());
describe('ID-only wallet PIN', () => {
 it('defaults to 8888 at the required device-local key', () => {expect(DEFAULT_WALLET_PIN).toBe('8888');expect(readWalletPin()).toBe('8888');expect(localStorage.getItem('lovable_wallet_id_pin_v1')).toBe('8888');expect(WALLET_PIN_KEY).toBe('lovable_wallet_id_pin_v1');});
 it('protects ID_CARD but not insurance or membership cards', () => {expect(isIdCard('ID_CARD')).toBe(true);expect(isIdCard('HEALTH_INSURANCE')).toBe(false);expect(isIdCard('SUPPLEMENTAL_INSURANCE')).toBe(false);expect(isIdCard('MEMBERSHIP_PASS')).toBe(false);});
 it('rejects an incorrect PIN and requires four digits', () => {expect(verifyWalletPin('1234')).toBe(false);expect(verifyWalletPin('8888')).toBe(true);expect(verifyWalletPin('888')).toBe(false);});
 it('only changes the PIN after current-code verification', () => {expect(changeWalletPin('1234','4321')).toBe(false);expect(changeWalletPin('8888','4321')).toBe(true);expect(verifyWalletPin('8888')).toBe(false);expect(verifyWalletPin('4321')).toBe(true);});
 it('keeps the ID unlock for exactly two minutes', () => {expect(WALLET_UNLOCK_MS).toBe(120000);});
 it('uses the requested crisp image dimensions and JPEG quality', () => {expect(WALLET_PHOTO_MAX_WIDTH).toBe(1600);expect(WALLET_PHOTO_QUALITY).toBe(0.92);});
});
