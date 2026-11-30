import { useEffect, useRef, useState } from 'react';
import { Delete, LockKeyhole } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import { isIdCard, readWalletPin, verifyWalletPin, changeWalletPin, WALLET_UNLOCK_MS } from '@/lib/wallet-pin';
import { tr, useLang } from '@/lib/i18n';
import { toast } from 'sonner';
export function useWalletPin() {
  const [pending, setPending] = useState(false);
  const [until, setUntil] = useState(0);
  const action = useRef<(() => void) | null>(null);
  useEffect(() => { readWalletPin(); const reset = () => setUntil(0); window.addEventListener('wallet-pin-changed', reset); return () => window.removeEventListener('wallet-pin-changed', reset); }, []);
  useEffect(() => { if (!until) return; const timer = window.setTimeout(() => setUntil(0), Math.max(0, until - Date.now())); return () => window.clearTimeout(timer); }, [until]);
  function request(type: string, next: () => void) {
    if (!isIdCard(type) || until > Date.now()) { next(); return; }
    action.current = next; setPending(true);
  }
  const prompt = <WalletPinPrompt open={pending} onClose={() => { setPending(false); action.current = null; }} onUnlock={() => { setUntil(Date.now() + WALLET_UNLOCK_MS); setPending(false); action.current?.(); action.current = null; }} />;
  return { request, prompt, unlocked: until > 0 };
}
function WalletPinPrompt({open,onClose,onUnlock}:{open:boolean;onClose:()=>void;onUnlock:()=>void}) {
  useLang(); const [pin,setPin] = useState(''); const [error,setError] = useState(false);
  useEffect(() => { if (open) { setPin(''); setError(false); } }, [open]);
  function enter(next: string) { setPin(next); setError(false); if (next.length === 4) { if (verifyWalletPin(next)) onUnlock(); else { setError(true); setPin(''); } } }
  return <Dialog open={open} onOpenChange={v=>{if(!v)onClose();}}><DialogContent className="max-w-xs"><DialogTitle className="flex items-center gap-2"><LockKeyhole className="size-5"/>{tr('Carte d’identité verrouillée','ID card locked')}</DialogTitle><DialogDescription>{tr('Code PIN du portefeuille','Wallet PIN')}</DialogDescription><Input aria-label={tr('Code PIN du portefeuille','Wallet PIN')} type="password" inputMode="numeric" maxLength={4} autoComplete="off" value={pin} onChange={e=>enter(e.target.value.replace(/\D/g,''))}/>{error && <p role="alert" className="text-sm text-destructive">{tr('Code PIN incorrect','Incorrect PIN')}</p>}<div className="grid grid-cols-3 gap-2">{['1','2','3','4','5','6','7','8','9'].map(n=><Button key={n} variant="outline" className="h-12 text-xl" onClick={()=>enter(pin+n)}>{n}</Button>)}<Button variant="ghost" onClick={onClose}>{tr('Annuler','Cancel')}</Button><Button variant="outline" className="h-12 text-xl" onClick={()=>enter(pin+'0')}>0</Button><Button variant="ghost" aria-label={tr('Effacer','Delete')} onClick={()=>enter(pin.slice(0,-1))}><Delete/></Button></div></DialogContent></Dialog>;
}
export function WalletPinSettings() {
  useLang(); const [current,setCurrent]=useState(''); const [next,setNext]=useState(''); const [confirm,setConfirm]=useState('');
  return <form className="space-y-3" onSubmit={e=>{e.preventDefault();if(next!==confirm || !changeWalletPin(current,next)){toast.error(tr('Vérifiez le code actuel et les 4 nouveaux chiffres.','Check the current PIN and the four new digits.'));return;}setCurrent('');setNext('');setConfirm('');toast.success(tr('Code PIN du portefeuille enregistré','Wallet PIN saved'));}}><h3 className="font-semibold">{tr('Code PIN des cartes d’identité','ID card PIN')}</h3>{[[tr('Code actuel','Current PIN'),current,setCurrent],[tr('Nouveau code','New PIN'),next,setNext],[tr('Confirmer le nouveau code','Confirm new PIN'),confirm,setConfirm]].map(([label,value,set])=><label key={String(label)} className="grid gap-1 text-sm">{String(label)}<Input type="password" inputMode="numeric" pattern="[0-9]{4}" maxLength={4} required value={String(value)} onChange={e=>{if(typeof set==='function')set(e.target.value.replace(/\D/g,''));}}/></label>)}<Button type="submit">{tr('Enregistrer le PIN du portefeuille','Save wallet PIN')}</Button></form>;
}
