// Private, space-prefixed paths are the cache keys; never cache sessions or tokens.
async function database(): Promise<IDBDatabase> {
  if (typeof window === 'undefined') throw new Error('Browser required');
  return new Promise((resolve,reject)=>{ const r=indexedDB.open('fb-wallet-photos-v1',1); r.onupgradeneeded=()=>r.result.createObjectStore('photos'); r.onsuccess=()=>resolve(r.result); r.onerror=()=>reject(r.error); });
}
export async function cacheWalletPhoto(path: string, blob: Blob): Promise<void> {
  const db=await database(); return new Promise((resolve,reject)=>{ const t=db.transaction('photos','readwrite'); t.objectStore('photos').put(blob,path); t.oncomplete=()=>{db.close();resolve();}; t.onerror=()=>{db.close();reject(t.error);}; });
}
export async function readWalletPhoto(path: string): Promise<Blob | undefined> {
  const db=await database(); return new Promise((resolve,reject)=>{ const t=db.transaction('photos'); const r=t.objectStore('photos').get(path); r.onsuccess=()=>resolve(r.result as Blob | undefined); t.oncomplete=()=>db.close(); r.onerror=()=>{db.close();reject(r.error);}; });
}
export async function deleteWalletPhoto(path?: string): Promise<void> {
  if (typeof window === 'undefined') return;
  const db=await database(); return new Promise((resolve,reject)=>{ const t=db.transaction('photos','readwrite'); if(path)t.objectStore('photos').delete(path); else t.objectStore('photos').clear(); t.oncomplete=()=>{db.close();resolve();}; t.onerror=()=>{db.close();reject(t.error);}; });
}
