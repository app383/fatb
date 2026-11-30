import { describe, it, expect } from 'vitest';
import { webcrypto } from 'node:crypto';
import { encryptBackup, decryptBackup } from './backupCrypto';
Object.defineProperty(globalThis,'crypto',{value:webcrypto,configurable:true});
describe('PIN/passphrase protected backup',()=>{
 it('encrypts with a 4-digit PIN and restores exact photos and data',async()=>{const text=JSON.stringify({frontImageDataUrl:'data:image/png;base64,YWJj',memberId:'123 456 789'});const encrypted=await encryptBackup(text,'4321');expect(JSON.stringify(encrypted)).not.toContain('123 456 789');expect(await decryptBackup(encrypted,'4321')).toBe(text);});
 it('rejects the wrong PIN and tampered ciphertext',async()=>{const encrypted=await encryptBackup('private','4321');await expect(decryptBackup(encrypted,'9999')).rejects.toThrow();await expect(decryptBackup({...encrypted,ciphertext:'AA'+encrypted.ciphertext.slice(2)},'4321')).rejects.toThrow();});
 it('creates distinct salt and ciphertext for repeated passphrase exports',async()=>{const a=await encryptBackup('private','a long passphrase'),b=await encryptBackup('private','a long passphrase');expect(a.salt).not.toBe(b.salt);expect(a.ciphertext).not.toBe(b.ciphertext);});
});
