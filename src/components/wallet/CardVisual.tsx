import { useState } from 'react';
import { Eye, EyeOff, Receipt, Copy, LockKeyhole } from 'lucide-react';
import { toast } from 'sonner';
import { Link } from '@tanstack/react-router';
import { Button } from '@/components/ui/button';
import { useMediaUrl } from '@/lib/storage';
import { tr, useLang } from '@/lib/i18n';
import type { Row } from '@/lib/db';
import { Barcode, typeLabel } from './walletStack';
import { DocumentViewer } from '@/components/expenses/DocumentMedia';
import { isIdCard } from '@/lib/wallet-pin';
import { useWalletPin } from './WalletPin';
export function WalletFace({doc,authorized=false,onEnlarge}:{doc:Row<'wallet_documents'>;authorized?:boolean;onEnlarge?:()=>void}) {
  const media = useMediaUrl(isIdCard(doc.document_type) && !authorized ? null : doc.photo_path);
  if (isIdCard(doc.document_type) && !authorized) return <LockKeyhole className="size-8 text-primary" aria-label={tr('Carte verrouillée','Locked card')}/>;
  return media.data && !/\.pdf$/i.test(doc.photo_path || '') ? <img src={media.data} alt={tr('Photo de carte','Card photo')} className="h-24 w-full object-contain" onClick={e=>{if(onEnlarge){e.stopPropagation();onEnlarge();}}}/> : null;
}
function Photo({path,hidden,onOpen}:{path:string|null;hidden:boolean;onOpen:()=>void}) {
  const media=useMediaUrl(path);
  if(!media.data)return <p className="grid aspect-[1.586] place-items-center text-sm text-muted-foreground">{tr('Photo non ajoutée','Photo not added')}</p>;
  return <Button variant="ghost" className="h-auto w-full overflow-hidden rounded-lg bg-muted p-0" onClick={onOpen} aria-label={tr('Agrandir la photo','Enlarge photo')} disabled={hidden}>{/\.pdf$/i.test(path||'')?<span className="grid aspect-[1.586] place-items-center">{tr('Ouvrir le PDF','Open PDF')}</span>:<img src={media.data} alt={tr('Photo de carte','Card photo')} className={`aspect-[1.586] w-full object-contain ${hidden?'blur-lg':''}`}/>}</Button>;
}
export function CardVisual({doc,authorized=false}:{doc:Row<'wallet_documents'>;authorized?:boolean}) {
  useLang();const [side,setSide]=useState<'front'|'back'|'details'>(doc.photo_path?'front':'details');const [hidden,setHidden]=useState(false);const [viewer,setViewer]=useState<string|null>(null);const pin=useWalletPin();
  const number=doc.member_id||doc.document_number||'';const path=side==='back'?doc.photo_back_path:doc.photo_path;
  if(isIdCard(doc.document_type)&&!authorized&&!pin.unlocked)return <div className="space-y-2"><Button variant="outline" className="min-h-24 w-full" onClick={()=>pin.request(doc.document_type,()=>setHidden(false))}><LockKeyhole className="size-5"/>{tr('Déverrouiller la carte d’identité','Unlock ID card')}</Button>{pin.prompt}</div>;
  return <div className="space-y-3"><p className="text-sm text-muted-foreground">{typeLabel(doc.document_type)}</p><div className="flex flex-wrap items-center gap-1">{(['front','back','details'] as const).map(s=><Button key={s} size="sm" variant={side===s?'soft':'ghost'} aria-pressed={side===s} onClick={()=>setSide(s)}>{s==='front'?tr('Photo recto','Front photo'):s==='back'?tr('Photo verso','Back photo'):tr('Détails & code-barres','Details & barcode')}</Button>)}<Button size="icon" variant="ghost" aria-label={hidden?tr('Afficher les données privées','Show private data'):tr('Masquer les données privées','Hide private data')} onClick={()=>setHidden(!hidden)}>{hidden?<EyeOff className="size-4"/>:<Eye className="size-4"/>}</Button></div>{side==='details'?<div className="min-h-40 space-y-2 rounded-lg border border-border p-3"><p className="font-semibold">{doc.holder_name}</p><p className={`break-all font-mono ${hidden?'blur-md select-none':''}`}>{number}</p>{!hidden&&number&&<Barcode value={number}/>}<p className={`whitespace-pre-wrap break-words text-sm ${hidden?'blur-md select-none':''}`}>{doc.notes}</p><p className="text-sm">{doc.group_number} {doc.rx_bin} {doc.plan_type}</p></div>:<Photo path={path} hidden={hidden} onOpen={()=>setViewer(path)}/>}<div className="flex flex-wrap gap-2">{side!=='details'&&path&&<Button size="sm" variant="outline" disabled={hidden} onClick={()=>setViewer(path)}>{tr('Agrandir','Enlarge')}</Button>}{number&&!hidden&&<Button size="sm" variant="outline" onClick={async()=>{try{await navigator.clipboard.writeText(number);toast.success(tr('Numéro copié','ID number copied'));}catch{toast.error(tr('Copie impossible','Unable to copy'));}}}><Copy className="size-4"/>{tr('Copier le numéro','Copy ID number')}</Button>}{/INSURANCE|MUTUAL|HSA|FSA|PAYMENT|CREDIT/i.test(doc.document_type+' '+doc.title)&&<Button size="sm" variant="soft" asChild><Link to="/expenses" search={{wallet:doc.id}}><Receipt className="size-4"/>{tr('Noter une dépense','Log expense')}</Link></Button>}</div><DocumentViewer path={viewer} onClose={()=>setViewer(null)}/>{pin.prompt}</div>;
}
