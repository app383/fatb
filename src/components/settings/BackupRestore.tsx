import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Share2, Lock, Cloud } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { tr, useLang, appLocale } from '@/lib/i18n';
import { toast } from 'sonner';
import { useSpace } from '@/hooks/use-space';
import { backupCounts, fetchBackupArchive, restoreArchive, validateArchive, type BackupArchive } from '@/utils/backupArchive';
import { decryptBackup, encryptBackup, type EncryptedBackup } from '@/utils/backupCrypto';
import { driveClientId, driveToken, saveDrive, listDrive, readDrive } from '@/utils/googleDriveBackup';
const tableNames: Record<string,[string,string]> = {profiles:['Profil','Profile'],pregnancy_logs:['Journal grossesse','Pregnancy logs'],kick_sessions:['Coups de bébé','Kick sessions'],baby_logs:['Journal bébé','Baby logs'],journal_entries:['Photos & souvenirs','Photos & journal'],appointments:['Rendez-vous','Appointments'],checklist_items:['Liste de préparation','Checklist'],medical_contacts:['Contacts médicaux','Medical contacts'],expenses:['Dépenses','Expenses'],wallet_documents:['Cartes du portefeuille','Wallet cards'],glycemia_records:['Glycémie','Blood sugar'],contractions:['Contractions','Contractions'],baby_names:['Prénoms','Baby names'],couple_notes:['Notes du couple','Couple notes'],ivf_state:['Parcours FIV','IVF tracking'],notebook_notes:['Carnet','Notebook'],voice_memos:['Mémos vocaux','Voice memos']};
function tableLabel(key:string) {const label=tableNames[key];return label?tr(label[0],label[1]):key;}
function download(file: File) { const url=URL.createObjectURL(file);const a=document.createElement('a');a.href=url;a.download=file.name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000); }
export function BackupRestore() {
  useLang();const query=useQueryClient();const space=useSpace();const picker=useRef<HTMLInputElement>(null);
  const [busy,setBusy]=useState(false),[lock,setLock]=useState(false),[pass,setPass]=useState(''),[last,setLast]=useState(''),[file,setFile]=useState<File|null>(null),[incoming,setIncoming]=useState<BackupArchive|null>(null),[encrypted,setEncrypted]=useState<EncryptedBackup|null>(null),[unlock,setUnlock]=useState(''),[mode,setMode]=useState<'merge'|'replace'>('merge'),[confirmed,setConfirmed]=useState(false),[driveFiles,setDriveFiles]=useState<{id:string;name:string}[]|null>(null),[token,setToken]=useState('');
  useEffect(()=>{if(space.data)setLast(localStorage.getItem(`fb-last-backup:${space.data.ownerId}`)||'');},[space.data]);
  const ready = !!space.data && !busy;
  async function run(action:()=>Promise<void>) {setBusy(true);try{await action();}catch(e){toast.error(tr('Opération impossible','Operation failed'),{description:e instanceof Error && e.message.includes('recovery incomplete') ? tr('Récupération incomplète : conservez votre fichier et reconnectez-vous avant de réessayer.','Recovery incomplete: keep your file and reconnect before retrying.') : tr('Vérifiez le fichier, votre connexion et le code de déchiffrement.','Check the file, connection, and decryption code.')});}finally{setBusy(false);}}
  async function backup(toDrive=false) {
    if(lock && !pass){toast.error(tr('Entrez un PIN à 4 chiffres ou une phrase secrète.','Enter a 4-digit PIN or a passphrase.'));return;}
    if(lock && /^\d+$/.test(pass) && !/^\d{4}$/.test(pass)){toast.error(tr('Le PIN doit contenir 4 chiffres.','The PIN must contain 4 digits.'));return;}
    // Open OAuth synchronously from the user gesture before archive preparation.
    const access=toDrive?await driveToken():'';
    const archive=await fetchBackupArchive();const text=JSON.stringify(lock?await encryptBackup(JSON.stringify(archive),pass):archive);
    const out=new File([text],`F&B-Maman-Bebe-Backup-${archive.createdAt.slice(0,10)}.json`,{type:'application/json'});
    if(toDrive)await saveDrive(out,access);else download(out);
    setFile(out);setPass('');setLast(archive.createdAt);if(space.data)localStorage.setItem(`fb-last-backup:${space.data.ownerId}`,archive.createdAt);
    toast.success(tr('Sauvegarde créée','Backup created'));
  }
  async function load(text:string) {setConfirmed(false);setMode('merge');const raw=JSON.parse(text) as unknown;if(raw&&typeof raw==='object'&&'format' in raw&&raw.format==='fb-encrypted'){setEncrypted(raw as EncryptedBackup);setIncoming(null);setUnlock('');}else{setIncoming(validateArchive(raw));setEncrypted(null);}}
  async function restore() {if(!incoming || !confirmed)return;await restoreArchive(incoming,mode);await query.invalidateQueries();setIncoming(null);toast.success(tr('Sauvegarde restaurée','Backup restored'));}
  const currentCounts = query.getQueryCache().getAll().filter(q=>q.queryKey[0]==='rows' && Array.isArray(q.state.data));
  return <section className="space-y-4 border-y border-border py-5">
    <h2 className="flex items-center gap-2 text-xl"><Cloud className="size-5 text-primary"/>{tr('Sauvegarde & restauration Google Drive','Google Drive Backup & Restore')}</h2>
    <p className="text-sm text-muted-foreground">{tr('Dernier fichier créé :','Last file created:')} {last?new Date(last).toLocaleString(appLocale()):tr('Jamais','Never')}</p>
    <p className="text-sm text-muted-foreground">{tr('Cartes, reçus, notes et photos inclus.','Cards, receipts, notes, and photos included.')}</p>
    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">{currentCounts.filter((q,i,all)=>all.findIndex(x=>x.queryKey[1]===q.queryKey[1])===i).map(q=><span key={String(q.queryKey[1])}>{tableLabel(String(q.queryKey[1]))}: {(q.state.data as unknown[]).length}</span>)}</div>
    <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={lock} onChange={e=>setLock(e.target.checked)}/><Lock className="size-4"/>{tr('Chiffrer le fichier','Encrypt file')}</label>
    {lock && <div className="max-w-sm space-y-2"><label className="grid gap-1 text-sm">{tr('PIN (4 chiffres) / phrase secrète','PIN (4 digits) / passphrase')}<Input type="password" autoComplete="new-password" value={pass} onChange={e=>setPass(e.target.value)}/></label><p className="text-xs text-muted-foreground">{tr('Une longue phrase est plus sûre qu’un PIN. Sans ce code, le fichier ne peut pas être restauré.','A long passphrase is safer than a PIN. Without this code, the file cannot be restored.')}</p></div>}
    {!lock && <p className="text-xs text-alert">{tr('Sans chiffrement, le fichier contient vos données privées lisibles.','Without encryption, the file contains readable private data.')}</p>}
    <div className="flex flex-wrap gap-2">
      <Button disabled={!ready} onClick={()=>void run(()=>backup())}><Download className="size-4"/>{busy?tr('Préparation…','Preparing…'):tr('Sauvegarder le fichier','Backup package')}</Button>
      {file && <Button variant="outline" disabled={busy} onClick={()=>void run(async()=>{if(typeof navigator.canShare==='function'&&navigator.canShare({files:[file]}))await navigator.share({files:[file],title:tr('Sauvegarde F&B','F&B backup')});else{download(file);toast.info(tr('Enregistrez ce fichier dans Google Drive.','Save this file to Google Drive.'));}})}><Share2 className="size-4"/>{tr('Partager / enregistrer dans Drive','Share / save to Drive')}</Button>}
      <Button variant="outline" disabled={!ready} onClick={()=>picker.current?.click()}><Upload className="size-4"/>{tr('Restaurer depuis Drive / fichier','Restore from Drive / file')}</Button>
      {driveClientId() && <><Button variant="soft" disabled={!ready} onClick={()=>void run(()=>backup(true))}><Cloud className="size-4"/>{tr('Sauvegarder sur Drive','Backup to Drive')}</Button><Button variant="soft" disabled={!ready} onClick={()=>void run(async()=>{const access=await driveToken();setToken(access);setDriveFiles(await listDrive(access));})}>{tr('Ouvrir mes sauvegardes Drive','Open my Drive backups')}</Button></>}
    </div>
    <input ref={picker} type="file" accept="application/json,.json" className="sr-only" onChange={e=>{const chosen=e.target.files?.[0];e.target.value='';if(chosen)void run(async()=>{if(chosen.size>100*1024*1024)throw new Error('File too large');await load(await chosen.text());});}}/>
    <Dialog open={!!encrypted} onOpenChange={v=>{if(!busy&&!v)setEncrypted(null);}}><DialogContent><DialogTitle>{tr('Déverrouiller la sauvegarde','Unlock backup')}</DialogTitle><DialogDescription>{tr('Entrez le code utilisé lors de l’export.','Enter the code used during export.')}</DialogDescription><Input type="password" aria-label={tr('Code de déchiffrement','Decryption code')} value={unlock} onChange={e=>setUnlock(e.target.value)}/><Button disabled={busy||!unlock} onClick={()=>void run(async()=>{if(!encrypted)return;const archive=validateArchive(JSON.parse(await decryptBackup(encrypted,unlock)));setIncoming(archive);setEncrypted(null);setUnlock('');})}>{tr('Déverrouiller','Unlock')}</Button></DialogContent></Dialog>
    <Dialog open={!!incoming} onOpenChange={v=>{if(!busy&&!v)setIncoming(null);}}><DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>{tr('Confirmer la restauration','Confirm restore')}</DialogTitle><DialogDescription>{incoming?new Date(incoming.createdAt).toLocaleString(appLocale()):''} · {incoming?Object.keys(incoming.media).length:0} {tr('fichiers médias','media files')}</DialogDescription>
      <dl className="grid grid-cols-2 gap-2 text-sm">{incoming&&backupCounts(incoming).map(c=><div key={c.table}><dt>{tableLabel(c.table)}</dt><dd>{c.count}</dd></div>)}</dl>
      <div className="flex gap-2"><Button variant={mode==='merge'?'default':'outline'} onClick={()=>{setMode('merge');setConfirmed(false);}}>{tr('Fusionner','Merge')}</Button><Button variant={mode==='replace'?'alert':'outline'} onClick={()=>{setMode('replace');setConfirmed(false);}}>{tr('Remplacer','Replace')}</Button></div>
      <p className="text-sm text-muted-foreground">{mode==='merge'?tr('Les mêmes éléments seront mis à jour ; les autres restent.','Matching items will be updated; others remain.'):tr('Les éléments absents du fichier seront supprimés des sections incluses. Cela affecte aussi votre partenaire.','Items absent from the file will be removed from included sections. This also affects your partner.')}</p>
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/>{tr('Je confirme ce choix. Aucun autre appareil ne doit modifier les données pendant la restauration.','I confirm this choice. No other device should edit data during restore.')}</label>
      <Button disabled={busy||!confirmed} onClick={()=>void run(restore)}>{busy?tr('Restauration…','Restoring…'):tr('Restaurer','Restore')}</Button>
    </DialogContent></Dialog>
    <Dialog open={!!driveFiles} onOpenChange={v=>{if(!v){setDriveFiles(null);setToken('');}}}><DialogContent><DialogTitle>{tr('Sauvegardes Drive','Drive backups')}</DialogTitle><DialogDescription>{tr('Fichiers créés par cette application.','Files created by this application.')}</DialogDescription>{driveFiles?.length===0&&<p>{tr('Aucune sauvegarde','No backups')}</p>}{driveFiles?.map(f=><Button key={f.id} className="h-auto whitespace-normal break-all" variant="outline" disabled={busy} onClick={()=>void run(async()=>{await load(await readDrive(f.id,token));setDriveFiles(null);setToken('');})}>{f.name}</Button>)}</DialogContent></Dialog>
  </section>;
}
