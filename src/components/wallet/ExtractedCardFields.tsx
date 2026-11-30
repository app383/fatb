import { Input } from '@/components/ui/input';
import { tr, useLang } from '@/lib/i18n';
const fields=[['DOB','Date de naissance','Date of birth','date'],['ISS','Date de délivrance','Issue date','date'],['Address','Adresse','Address','text'],['SEX','Sexe','Sex','text'],['HGT','Taille','Height','text'],['EYES','Couleur des yeux','Eye color','text'],['DD','Discriminateur du document','Document discriminator','text'],['RxPCN','RxPCN','RxPCN','text'],['Phone','Service clients','Customer service phone','tel']] as const;
export function ExtractedCardFields({notes,onChange,idCard}:{notes:string;onChange:(notes:string)=>void;idCard:boolean}) {
  useLang();
  return <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{fields.filter(([key])=>idCard ? key!=='RxPCN'&&key!=='Phone' : key==='RxPCN'||key==='Phone').map(([key,fr,en,type])=>{
    const re=new RegExp(`^${key}: ?(.*)$`,'m');const value=notes.match(re)?.[1]||'';
    return <label key={key} className="grid gap-1.5 text-sm font-medium">{tr(fr,en)}<Input type={type} value={value} onChange={e=>{const line=`${key}: ${e.target.value}`;onChange(re.test(notes)?notes.replace(re,()=>line):[notes,line].filter(Boolean).join('\n'));}}/></label>;
  })}</div>;
}
