import { DocumentViewer } from "@/components/expenses/DocumentMedia";
import { useWalletPin } from "@/components/wallet/WalletPin";
import { isIdCard } from "@/lib/wallet-pin";
import { ExtractedCardFields } from "@/components/wallet/ExtractedCardFields";
import { CardVisual, WalletFace } from "@/components/wallet/CardVisual";
import { useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { CreditCard, Plus, ScanLine, Pencil, Trash2, ArrowUp, ArrowDown } from "lucide-react";
import { useWalletOrder, QUICK_ADD, typeLabel } from "@/components/wallet/walletStack";
import { toast } from "sonner";
import {
  useRows,
  useInsertRow,
  useUpdateRow,
  useDeleteRow,
  type Row,
} from "@/lib/db";
import {
  uploadMedia,
  removeMedia,
} from "@/lib/storage";
import { scanWalletCardLocal } from "@/utils/localScan";
import { fillEmptyCardFields } from "@/utils/localCardOcr";
import { cardGradientStyle } from "@/components/wallet/cardColors";
import { WalletCardColorPicker } from "@/components/wallet/WalletCardColorPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { tr, useLang, localize } from "@/lib/i18n";
type Document = Row<"wallet_documents">;
const empty = {
  title: "",
  document_type: "INSURANCE",
  holder_name: "",
  member_id: "",
  group_number: "",
  rx_bin: "",
  plan_type: "",
  copay_info: "",
  expiration_date: "",
  notes: "",
};
const labels: Record<keyof typeof empty, string> = {
  title: "Titre",
  document_type: "Type de document",
  holder_name: "Titulaire",
  member_id: "Member ID",
  group_number: "Group Number",
  rx_bin: "RxBIN",
  plan_type: "Forfait",
  copay_info: "Co-Paiement",
  expiration_date: "Expiration",
  notes: "Notes",
};
const keys = Object.keys(labels) as Array<keyof typeof empty>;
export function StackedWalletCard() {
  useLang();
  const query = useRows("wallet_documents");
  const insert = useInsertRow("wallet_documents", tr("Carte ajoutée"));
  const update = useUpdateRow("wallet_documents", tr("Carte mise à jour"));
  const remove = useDeleteRow("wallet_documents", tr("Carte supprimée"));
  const scan = scanWalletCardLocal;
  const pin = useWalletPin();
  const typeLocked = useRef(false);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [detail, setDetail] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Document | null>(null);
  const [fields, setFields] = useState(empty);
  const [colors, setColors] = useState({
    colorHex: "#C68B59",
    endHex: "#8C5A32",
  });
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const rows = query.data ?? [];
  const active = rows.find((r) => r.id === activeId) ?? rows[0];
  const [ordered, move] = useWalletOrder(rows);
  function begin(row: Document | null = null, presetType?: string) {
    setEditing(row);
    typeLocked.current = !!row || !!presetType;
    setFields(
      row
        ? {
            title: row.title,
            document_type: row.document_type,
            holder_name: row.holder_name ?? "",
            member_id: row.member_id || row.document_number || "",
            group_number: row.group_number ?? "",
            rx_bin: row.rx_bin ?? "",
            plan_type: row.plan_type ?? "",
            copay_info: row.copay_info ?? "",
            expiration_date: row.expiration_date ?? "",
            notes: row.notes ?? "",
          }
        : { ...empty, document_type: presetType ?? empty.document_type, title: presetType ? typeLabel(presetType) : "" },
    );
    setColors({
      colorHex: row?.card_color_hex || "#C68B59",
      endHex: row?.card_gradient_end_hex ?? "#8C5A32",
    });
    setFrontFile(null);
    setBackFile(null);
    setOpen(true);
  }
  function validate(file: File) {
    if (file.size > 18 * 1024 * 1024)
      throw new Error("Fichier trop volumineux (max 18 Mo)");
    if (!file.type.startsWith("image/") && file.type !== "application/pdf")
      throw new Error("Veuillez sélectionner une image ou un PDF.");
  }
  async function scanFiles(front = frontFile, back = backFile) {
    if ((!front && !back) || scanning) return;
    setScanning(true); setProgress(0);
    try {
      const media = async (file: File) => { validate(file); return file; };
      const result = await scan({
        data: {
          ...(front ? { front: await media(front) } : {}),
          ...(back ? { back: await media(back) } : {}),
          documentType: fields.document_type,
          lockType: typeLocked.current,
        }, onProgress: setProgress,
      });
      if (result.photos.front) setFrontFile(result.photos.front);
      if (result.photos.back) setBackFile(result.photos.back);
      const d = result.data;
      setFields((p) => ({
        ...fillEmptyCardFields(p, {
          title: d.title,
          holder_name: d.holderName,
          member_id: d.memberId,
          group_number: d.groupNumber,
          rx_bin: d.rxBin,
          plan_type: d.planType,
          copay_info: d.copayInfo,
          expiration_date: d.expirationDate,
          notes: d.notesSummary,
        }),
        document_type: typeLocked.current ? p.document_type : d.documentType || p.document_type,
      }));
      toast.success(tr("Informations extraites — vérifiez avant d'enregistrer."));
    } catch (e) {
      toast.error(localize(e instanceof Error ? e.message : tr("Analyse impossible")));
    } finally {
      setScanning(false);
    }
  }
  async function save(e: FormEvent) {
    e.preventDefault();
    if (busy || scanning) return;
    if (
      !/^#[\da-f]{6}$/i.test(colors.colorHex) ||
      (colors.endHex && !/^#[\da-f]{6}$/i.test(colors.endHex))
    ) {
      toast.error(tr("Veuillez choisir une couleur hexadécimale valide."));
      return;
    }
    setBusy(true);
    const uploaded: string[] = [];
    let committed = false;
    try {
      if (frontFile) validate(frontFile);
      if (backFile) validate(backFile);
      const front = frontFile ? await uploadMedia(frontFile, "wallet") : null;
      if (front) uploaded.push(front);
      const backPath = backFile ? await uploadMedia(backFile, "wallet") : null;
      if (backPath) uploaded.push(backPath);
      const values = {
        ...fields,
        title: fields.title.trim(),
        document_number: fields.member_id,
        photo_path: front ?? editing?.photo_path ?? null,
        photo_back_path: backPath ?? editing?.photo_back_path ?? null,
        card_color_hex: colors.colorHex,
        card_gradient_end_hex: colors.endHex,
      };
      if (editing) await update.mutateAsync({ id: editing.id, values });
      else {
        const created = await insert.mutateAsync(values);
        if (created[0]) setActiveId(created[0].id);
      }
      committed = true;
      setOpen(false);
      if (editing)
        await Promise.all(
          [
            front ? editing.photo_path : null,
            backPath ? editing.photo_back_path : null,
          ].map((p) => removeMedia(p).catch(() => {})),
        );
    } catch (e) {
      if (!committed)
        await Promise.all(uploaded.map((p) => removeMedia(p).catch(() => {})));
      toast.error(localize(e instanceof Error ? e.message : tr("Enregistrement impossible")));
    } finally {
      setBusy(false);
    }
  }
  async function deleteActive() {
    if (!active || !window.confirm(localize(`Supprimer « ${active.title} » ?`))) return;
    try {
      await remove.mutateAsync(active.id);
      setDetail(false);
      setActiveId(null);
      await Promise.all(
        [active.photo_path, active.photo_back_path].map((p) =>
          removeMedia(p).catch(() => {}),
        ),
      );
    } catch {}
  }
  return (
    <section className="card-soft space-y-4 overflow-hidden p-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg">{tr("Portefeuille Digital ID & Assurance")}</h2>
        <Button
          variant="soft"
          size="icon"
          className="size-11 shrink-0"
          aria-label={tr("Ajouter une carte")}
          onClick={() => begin()}
        >
          <Plus className="size-5" />
        </Button>
      </div>
      {localize(query.isPending ? (
        <div className="h-48 animate-pulse rounded-3xl bg-muted" />
      ) : query.isError ? (
        <Button variant="soft" onClick={() => query.refetch()}>
          {tr("Portefeuille indisponible — Réessayer")}</Button>
      ) : !active ? (
        <div className="space-y-3 rounded-2xl border-2 border-dashed border-border p-4 text-center">
          <CreditCard className="mx-auto size-8 text-primary" />
          <h3>{tr("Ajouter votre première carte")}</h3>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {QUICK_ADD.map(([type, label]) => (
              <Button variant="outline" key={type} onClick={() => begin(null, type)} className="rounded-xl border border-border bg-background p-3 text-sm hover:bg-accent">{localize(label)}</Button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <div className="relative" style={{ height: `${(ordered.length - 1) * 62 + 190}px` }}>
            {ordered.map((r, i) => (
              <Button variant="ghost"
                key={r.id}
                onClick={() => pin.request(r.document_type, () => { setActiveId(r.id); setDetail(true); })}
                style={{ ...cardGradientStyle(r.card_color_hex, r.card_gradient_end_hex), top: `${i * 62}px`, zIndex: i }}
                className="absolute inset-x-0 flex h-[190px] items-stretch justify-start flex-col rounded-3xl p-4 text-left shadow-[0_-6px_16px_-8px_rgba(0,0,0,0.35)] transition hover:-translate-y-1"
                aria-label={localize(`Afficher ${r.title}`)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-base font-bold">{localize(r.title)}</p>
                    <p className="truncate font-mono text-xs tracking-wider opacity-90 blur-md select-none">{isIdCard(r.document_type) ? "•••••••••" : localize(r.member_id || r.document_number || "—")}</p>
                  </div>
                  <span className="shrink-0 rounded-full bg-background/20 px-2 py-0.5 text-[10px] font-semibold uppercase">{localize(typeLabel(r.document_type))}</span>
                </div>
                <WalletFace doc={r} authorized={pin.unlocked} onEnlarge={() => pin.request(r.document_type, () => { setActiveId(r.id); setViewer(r.photo_path); })} />
                <div className="mt-auto flex justify-between text-sm">
                  <span>{localize(r.holder_name || "Titulaire non renseigné")}</span>
                  {localize(r.expiration_date && <span>{tr("Exp.")}{" "}{localize(r.expiration_date)}</span>)}
                </div>
              </Button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {QUICK_ADD.map(([type, label]) => (
              <Button variant="outline" key={type} onClick={() => begin(null, type)} className="rounded-xl border border-border bg-background p-2 text-xs hover:bg-accent">{localize(label)}</Button>
            ))}
          </div>
        </>
      ))}
      <Link
        to="/wallet"
        className="flex min-h-11 items-center justify-center text-sm text-primary"
      >
        {tr("Ouvrir le portefeuille")}</Link>
      <Dialog open={detail && !!active} onOpenChange={setDetail}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{localize(active?.title)}</DialogTitle>
            <DialogDescription>
              {tr("Informations et photos de votre carte.")}</DialogDescription>
          </DialogHeader>
          {active && (
            <div className="space-y-4">
              <CardVisual key={active.id} doc={active} authorized={pin.unlocked} />
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={ordered[0]?.id === active.id} onClick={() => move(active.id, -1)}><ArrowUp className="size-4" />{tr("Monter")}</Button>
                <Button size="sm" variant="outline" disabled={ordered[ordered.length - 1]?.id === active.id} onClick={() => move(active.id, 1)}><ArrowDown className="size-4" />{tr("Descendre")}</Button>
              </div>
              <div className="flex justify-between gap-2">
                <Button variant="soft" onClick={() => pin.request(active.document_type, () => begin(active))}>
                  <Pencil className="size-4" />
                  {tr("Modifier")}</Button>
                <Button
                  variant="ghost"
                  className="text-alert"
                  disabled={remove.isPending}
                  onClick={deleteActive}
                >
                  <Trash2 className="size-4" />
                  {tr("Supprimer")}</Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!busy && !scanning) setOpen(v);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {localize(editing
                ? tr("Modifier & Personnaliser la Carte")
                : tr("Ajouter & Scanner une Carte"))}
            </DialogTitle>
            <DialogDescription>
              {tr("Lecture automatique du texte sur l’appareil (Photo / PDF). Vérifiez les informations extraites avant de les enregistrer.")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-4">
            <fieldset disabled={busy || scanning} className="space-y-3">
              <legend className="mb-2 text-sm font-semibold">
                {tr("1. Attacher Recto & Verso :")}</legend>
              {(["Recto", "Verso"] as const).map((side) => {
                const setFile = side === "Recto" ? setFrontFile : setBackFile;
                const file = side === "Recto" ? frontFile : backFile;
                return (
                  <div
                    key={side}
                    className="space-y-2 rounded-xl border border-border p-3"
                  >
                    <label className="block space-y-1 text-sm">
                      <span>{localize(side)} {tr("— image ou PDF")}</span>
                      <Input
                        type="file"
                        accept="image/*,application/pdf"
                        onChange={(e) => { const chosen = e.target.files?.[0]; if (!chosen) return; setFile(chosen); void scanFiles(side === "Recto" ? chosen : frontFile, side === "Verso" ? chosen : backFile); }}
                      />
                    </label>
                    <label className="block space-y-1 text-xs text-muted-foreground">
                      <span>{tr("Photographier le")}{" "}{localize(side.toLowerCase())}</span>
                      <Input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => { const chosen = e.target.files?.[0]; if (!chosen) return; setFile(chosen); void scanFiles(side === "Recto" ? chosen : frontFile, side === "Verso" ? chosen : backFile); }}
                      />
                    </label>
                    {file && (
                      <p className="break-all text-xs text-muted-foreground">
                        {tr(file.name)}
                      </p>
                    )}
                  </div>
                );
              })}
            </fieldset>
            <Button
              type="button"
              variant="soft"
              className="min-h-11 w-full"
              disabled={busy || scanning || (!frontFile && !backFile)}
              onClick={() => void scanFiles()}
            >
              <ScanLine className="size-4" />
              {localize(scanning ? tr("Analyse en cours…") : tr("Scanner la carte"))}
            </Button>
            {scanning && <div role="status" className="space-y-2 text-sm"><p>{tr("Lecture du texte sur l’appareil…","Scanning text on device…")} {progress}%</p><progress className="w-full accent-primary" max={100} value={progress}/></div>}
            <fieldset disabled={busy || scanning} className="space-y-3">
              <legend className="mb-2 text-sm font-semibold">
                {tr("2. Informations Extraites :")}</legend>
              {keys.map((k) => (
                <label key={k} className="block space-y-1 text-sm">
                  <span>{tr(labels[k])}</span>
                  {k === "notes" ? (
                    <Textarea
                      value={fields[k]}
                      onChange={(e) =>
                        setFields((p) => ({ ...p, [k]: e.target.value }))
                      }
                    />
                  ) : (
                    <Input
                      type={k === "expiration_date" ? "date" : "text"}
                      required={k === "title" || k === "document_type"}
                      value={fields[k]}
                      onChange={(e) => {
                        if (k === "document_type") typeLocked.current = true;
                        setFields((p) => ({ ...p, [k]: e.target.value }));
                      }
                      }
                    />
                  )}
                </label>
              ))}
              <ExtractedCardFields notes={fields.notes} idCard={/ID|LICENSE/i.test(fields.document_type)} onChange={notes => setFields(f => ({ ...f, notes }))} />
              <WalletCardColorPicker value={colors} onChange={setColors} />
            </fieldset>
            <Button
              type="submit"
              className="min-h-11 w-full"
              disabled={busy || scanning || !fields.title.trim()}
            >
              {localize(busy ? tr("Enregistrement…") : tr("Enregistrer"))}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
      {pin.prompt}
      <DocumentViewer path={viewer && (!active || !isIdCard(active.document_type) || pin.unlocked) ? viewer : null} onClose={() => setViewer(null)} />
    </section>
  );
}
