export type EncryptedBackup = { format: 'fb-encrypted'; version: 1; iterations: number; salt: string; iv: string; ciphertext: string };
function b64(bytes: Uint8Array): string { let s=''; for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s); }
function bytes(s: string): Uint8Array<ArrayBuffer> { return Uint8Array.from(atob(s), c=>c.charCodeAt(0)); }
async function key(pass: string, salt: Uint8Array<ArrayBuffer>, iterations: number) {
  const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
export async function encryptBackup(text: string, pass: string): Promise<EncryptedBackup> {
  if(!pass) throw new Error('Passphrase required');
  const salt=crypto.getRandomValues(new Uint8Array(16)); const iv=crypto.getRandomValues(new Uint8Array(12)); const iterations=310000;
  const encrypted=await crypto.subtle.encrypt({name:'AES-GCM',iv},await key(pass,salt,iterations),new TextEncoder().encode(text));
  return {format:'fb-encrypted',version:1,iterations,salt:b64(salt),iv:b64(iv),ciphertext:b64(new Uint8Array(encrypted))};
}
export async function decryptBackup(input: EncryptedBackup, pass: string): Promise<string> {
  if(input.version!==1 || input.iterations!==310000 || typeof input.salt!=='string' || typeof input.iv!=='string' || typeof input.ciphertext!=='string')throw new Error('Invalid encryption format');
  const salt=bytes(input.salt), iv=bytes(input.iv); if(salt.length!==16 || iv.length!==12)throw new Error('Invalid encryption format');
  const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv},await key(pass,salt,input.iterations),bytes(input.ciphertext));
  return new TextDecoder().decode(plain);
}
