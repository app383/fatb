import { supabase } from '@/integrations/supabase/client';
import { currentSpaceOwnerId } from '@/hooks/use-space';
import { uploadMedia, fileToBase64 } from '@/lib/storage';
import { readWalletPhoto } from './walletPhotoCache';
import { BACKUP_COLUMNS } from './backupColumns';
export type BackupTable = keyof typeof BACKUP_COLUMNS;
export const BACKUP_TABLES = Object.keys(BACKUP_COLUMNS) as BackupTable[];
type RecordData = Record<string, unknown>;
export type BackupArchive = { format:'fb-backup'; version:1; createdAt:string; tables: Partial<Record<BackupTable,RecordData[]>>; media: Record<string,{type:string;base64:string}> };
const mediaFields = ['photo_path','photo_back_path','audio_path','profile_photo_path','receipt_path'];
export function validateArchive(raw: unknown): BackupArchive {
  if(!raw || typeof raw!=='object')throw new Error('Invalid backup');
  const a=raw as BackupArchive;
  if(a.format!=='fb-backup' || a.version!==1 || !a.tables || typeof a.tables!=='object' || !a.media || typeof a.media!=='object' || !Number.isFinite(Date.parse(a.createdAt)))throw new Error('Invalid backup');
  for(const [table,rows] of Object.entries(a.tables)) {
    if(!BACKUP_TABLES.includes(table as BackupTable) || !Array.isArray(rows) || rows.length>100000)throw new Error('Invalid backup table');
    const allowed: readonly string[]=BACKUP_COLUMNS[table as BackupTable]; const seen=new Set<string>();
    for(const row of rows) {
      if(!row || typeof row!=='object' || Array.isArray(row) || Object.keys(row).some(k=>!allowed.includes(k)))throw new Error('Invalid record');
      const id = table==='profiles' || table==='ivf_state' ? row['user_id'] : row['id'];
      if(typeof id!=='string' || !/^[\da-f]{8}-[\da-f]{4}-[\da-f]{4}-[\da-f]{4}-[\da-f]{12}$/i.test(id) || seen.has(id))throw new Error('Invalid record ID'); seen.add(id);
      for(const field of mediaFields) { const path=row[field]; if(path && (typeof path!=='string' || !a.media[path]))throw new Error('Missing media'); }
    }
  }
  for(const [path,m] of Object.entries(a.media))if(!path || !m || typeof m.type!=='string' || typeof m.base64!=='string' || !/^(image\/|audio\/|application\/pdf)/.test(m.type) || !/^[A-Za-z0-9+/]*={0,2}$/.test(m.base64))throw new Error('Invalid media');
  return a;
}
export async function fetchBackupArchive(): Promise<BackupArchive> {
  const archive: BackupArchive={format:'fb-backup',version:1,createdAt:new Date().toISOString(),tables:{},media:{}};
  for(const table of BACKUP_TABLES) {
    const rows: RecordData[]=[];
    for(let offset=0;;offset+=500){const result=await supabase.from(table).select('*').order(table==='profiles'||table==='ivf_state'?'user_id':'id').range(offset,offset+499);if(result.error)throw result.error;const batch=result.data as unknown as RecordData[];rows.push(...batch);if(batch.length<500)break;}
    archive.tables[table]=rows;
    for(const row of rows)for(const field of mediaFields){const path=row[field];if(typeof path!=='string'||!path||archive.media[path])continue;
      let blob=await readWalletPhoto(path).catch(()=>undefined);
      if(!blob){if(path.startsWith('data:')){blob=await (await fetch(path)).blob();}else{const result=await supabase.storage.from('media').download(path);if(result.error||!result.data)throw result.error || new Error('Media unavailable');blob=result.data;}}
      archive.media[path]={type:blob.type||'application/pdf',base64:await fileToBase64(blob)};
    }
  }
  return archive;
}
export function backupCounts(a: BackupArchive) { return Object.entries(a.tables).map(([table,rows])=>({table,count:rows?.length ?? 0})); }
export async function restoreArchive(archive: BackupArchive, mode:'merge'|'replace') {
  validateArchive(archive); const owner=await currentSpaceOwnerId();
  // Snapshot first: no destructive writes before every original row and image is recoverable.
  const rollback=await fetchBackupArchive(); const mediaMap=new Map<string,string>(); const uploaded:string[]=[];
  const inserted: Partial<Record<BackupTable,string[]>>={}; const touched=new Set<BackupTable>();
  try {
    for(const [path,m] of Object.entries(archive.media)) {
      const decoded=atob(m.base64);const bytes=Uint8Array.from(decoded,c=>c.charCodeAt(0));
      const folder=path.includes('/wallet/')?'wallet':'restored';
      const name=`media.${m.type==='application/pdf'?'pdf':m.type.split('/')[1]?.split(';')[0]||'bin'}`;
      const next=await uploadMedia(new Blob([bytes],{type:m.type}),folder,name);mediaMap.set(path,next);uploaded.push(next);
    }
    const rewritten: Partial<Record<BackupTable,RecordData[]>>={};
    for(const table of BACKUP_TABLES){const rows=archive.tables[table];if(!rows)continue;
      const existing=new Set((rollback.tables[table]||[]).map(r=>String(r['id'])));
      rewritten[table]=rows.map(row=>{const next: RecordData={...row,user_id:owner};if(table==='profiles')delete next['email'];
        if(table!=='profiles'&&table!=='ivf_state'&&row['user_id']!==owner&&!existing.has(String(row['id'])))next['id']=crypto.randomUUID();
        for(const field of mediaFields)if(typeof next[field]==='string'&&next[field])next[field]=mediaMap.get(next[field] as string) ?? null;
        return next;});
    }
    // Upsert all records before removing stale records; RLS checks every write in this space.
    for(const table of BACKUP_TABLES){const rows=rewritten[table];if(!rows?.length)continue;
      touched.add(table); const before=new Set((rollback.tables[table]||[]).map(r=>String(r['id'])));
      inserted[table]=rows.filter(r=>!before.has(String(r['id']))).map(r=>String(r['id']));
      const result=await supabase.from(table).upsert(rows as never,{onConflict:table==='profiles'||table==='ivf_state'?'user_id':'id'});if(result.error)throw result.error;}
    if(mode==='replace')for(const table of BACKUP_TABLES){if(table==='profiles'||table==='ivf_state'||!rewritten[table])continue;touched.add(table);const ids=new Set(rewritten[table]?.map(r=>String(r['id'])));const stale=(rollback.tables[table]||[]).filter(r=>!ids.has(String(r['id'])));for(const row of stale){const result=await supabase.from(table).delete().eq('id',String(row['id']));if(result.error)throw result.error;}}
    return rollback;
  } catch(error) {
    // Existing rows are restored on failure. Newly inserted rows are removed only if absent in snapshot.
    let rollbackFailed=false;
    for(const table of BACKUP_TABLES){if(!touched.has(table))continue;const before=rollback.tables[table]||[];if(before.length){const r=await supabase.from(table).upsert(before as never,{onConflict:table==='profiles'||table==='ivf_state'?'user_id':'id'});if(r.error)rollbackFailed=true;}
      if(table==='profiles'||table==='ivf_state')continue;
      for(const id of inserted[table]||[]){const r=await supabase.from(table).delete().eq('id',id);if(r.error)rollbackFailed=true;}
    }
    if(!rollbackFailed && uploaded.length)await supabase.storage.from('media').remove(uploaded);
    if(rollbackFailed)throw new Error('Restore failed; recovery incomplete. Keep your backup and reconnect before retrying.');
    throw error;
  }
}
