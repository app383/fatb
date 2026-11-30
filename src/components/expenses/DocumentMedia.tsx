import { useLang, localize, tr } from "@/lib/i18n";
import { TransformWrapper, TransformComponent } from "react-zoom-pan-pinch";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useId } from "react";
import { useMediaUrl } from "@/lib/storage";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

export function DocumentUpload({ label, onSelect, disabled = false, camera = false }: { label: string; onSelect: (file: File) => void; disabled?: boolean; camera?: boolean }) {
  useLang();
  const id = useId();
  return <div><label htmlFor={id} className={`flex min-h-11 cursor-pointer items-center justify-center rounded-xl border border-border bg-surface px-3 py-2 text-center text-sm font-semibold text-primary ${disabled ? "pointer-events-none opacity-50" : ""}`}>{localize(label)}</label><input id={id} className="sr-only" type="file" accept={camera ? "image/*" : "image/*,application/pdf"} {...(camera ? { capture: "environment" as const } : {})} disabled={disabled} onChange={e => { const file = e.target.files?.[0]; e.target.value = ""; if (file) onSelect(file); }} /></div>;
}

export function DocumentViewer({ path, onClose }: { path: string | null; onClose: () => void }) {
  useLang();
  const media = useMediaUrl(path);
  const pdf = /\.pdf(?:$|[?#])/i.test(path ?? "");
  return <Dialog open={!!path} onOpenChange={open => { if (!open) onClose(); }}><DialogContent className="h-dvh max-h-dvh w-screen max-w-none gap-2 overflow-hidden rounded-none p-3 sm:max-w-none sm:rounded-none"><DialogTitle className="pr-10">{tr("Document")}</DialogTitle>{media.isPending ? <p role="status">{tr("Chargement du document…")}</p> : media.data ? pdf ? <iframe title={tr("Document PDF")} src={media.data} className="h-[88dvh] w-full border border-border" /> : <TransformWrapper minScale={1} maxScale={8} centerOnInit wheel={{step:0.08}}>{({zoomIn,zoomOut,resetTransform})=><><div className="flex gap-2"><Button variant="outline" size="icon" aria-label={tr('Zoom avant','Zoom in')} title={tr('Zoom avant','Zoom in')} onClick={()=>zoomIn()}><ZoomIn/></Button><Button variant="outline" size="icon" aria-label={tr('Zoom arrière','Zoom out')} title={tr('Zoom arrière','Zoom out')} onClick={()=>zoomOut()}><ZoomOut/></Button><Button variant="outline" size="icon" aria-label={tr('Réinitialiser le zoom','Reset zoom')} title={tr('Réinitialiser le zoom','Reset zoom')} onClick={()=>resetTransform()}><RotateCcw/></Button></div><TransformComponent wrapperClass="!h-[85dvh] !w-full touch-none" contentClass="!h-full !w-full"><img src={media.data ?? ''} alt={tr("Document enregistré")} className="h-full w-full object-contain" draggable={false}/></TransformComponent></>}</TransformWrapper> : <p role="alert">{tr("Impossible de charger le document. Réessayez.")}</p>}</DialogContent></Dialog>;
}

export function validateDocument(file: File) {
  if (!(file.type.startsWith("image/") || file.type === "application/pdf")) throw new Error("Veuillez sélectionner une image ou un PDF valide (max 18 Mo).");
  if (file.size > 18 * 1024 * 1024) throw new Error("Fichier trop volumineux (max 18 Mo)");
}
