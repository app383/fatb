import { useWalletPin } from "@/components/wallet/WalletPin";
import { isIdCard } from "@/lib/wallet-pin";
import { QUICK_ADD, typeLabel } from "@/components/wallet/walletStack";
import { ExtractedCardFields } from "@/components/wallet/ExtractedCardFields";
import { CardVisual } from "@/components/wallet/CardVisual";
import { useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CreditCard, Plus, Pencil, Trash2, Copy, Shuffle } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { WalletCardColorPicker } from "@/components/wallet/WalletCardColorPicker";
import { cardGradientStyle } from "@/components/wallet/cardColors";
import {
  DocumentUpload,
  DocumentViewer,
  validateDocument,
} from "@/components/expenses/DocumentMedia";
import { useRows, useInsertRow, useUpdateRow, useDeleteRow, type Row, type Insert } from "@/lib/db";
import { uploadMedia, removeMedia } from "@/lib/storage";
import { scanWalletCardLocal } from "@/utils/localScan";
import { fillEmptyCardFields } from "@/utils/localCardOcr";
import { usePregnancy } from "@/hooks/use-profile";
import { tr, useLang, localize } from "@/lib/i18n";

export const Route = createFileRoute("/_authenticated/wallet")({
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Portefeuille Santé — Maman & Bébé" },
      {
        name: "description",
        content: "Gardez vos cartes d’assurance, identités et documents médicaux à portée de main.",
      },
      { property: "og:title", content: tr("Portefeuille Santé") },
      {
        property: "og:description",
        content: tr("Cartes santé, documents et scan intelligent recto-verso."),
      },
    ],
  }),
  component: WalletPage,
});
const types = [
  ["INSURANCE", "Assurance santé"],
  ["HEALTH_INSURANCE", "Assurance Santé"],
  ["SUPPLEMENTAL_INSURANCE", "Mutuelle"],
  ["MEMBERSHIP_PASS", "Adhésion / Pass"],
  ["MUTUAL", "Mutuelle"],
  ["VITAL", "Carte Vitale"],
  ["ID_CARD", "Carte d'identité"],
  ["BLOOD_TYPE", "Groupe sanguin"],
  ["MEDICAL_REPORT", "Compte-rendu médical"],
] as const;
const blank = () => ({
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
  google_drive_link: "",
});
type Form = ReturnType<typeof blank>;
function WalletPage() {
  useLang();
  const { momName } = usePregnancy();
  const rows = useRows("wallet_documents");
  const insert = useInsertRow("wallet_documents", tr("Carte enregistrée"));
  const update = useUpdateRow("wallet_documents", tr("Carte mise à jour"));
  const remove = useDeleteRow("wallet_documents");
  const scan = scanWalletCardLocal;
  const pin = useWalletPin();
  const typeLocked = useRef(false);
  const [progress, setProgress] = useState(0);
  const [filter, setFilter] = useState("Tout");
  const [order, setOrder] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Form>(() => blank());
  const [editing, setEditing] = useState<Row<"wallet_documents"> | null>(null);
  const [colors, setColors] = useState({ colorHex: "#C68B59", endHex: "#8C5A32" });
  const [front, setFront] = useState<File | null>(null);
  const [back, setBack] = useState<File | null>(null);
  const [frontPath, setFrontPath] = useState<string | null>(null);
  const [backPath, setBackPath] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [viewer, setViewer] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Row<"wallet_documents"> | null>(null);
  const locked = busy || scanning;
  const documents = useMemo(
    () =>
      [...(rows.data ?? [])]
        .sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))
        .filter(
          (d) =>
            filter === "Tout" ||
            (filter === "Identités"
              ? d.document_type.toUpperCase().includes("ID")
              : /MUTUAL|VITAL|INSURANCE/i.test(d.document_type)),
        ),
    [rows.data, order, filter],
  );
  function start(doc?: Row<"wallet_documents">, presetType?: string) {
    setEditing(doc ?? null);
    typeLocked.current = !!doc || !!presetType;
    setFront(null);
    setBack(null);
    setFrontPath(doc?.photo_path ?? null);
    setBackPath(doc?.photo_back_path ?? null);
    setForm(
      doc
        ? {
            title: doc.title,
            document_type: doc.document_type,
            holder_name: doc.holder_name ?? "",
            member_id: doc.member_id || doc.document_number || "",
            group_number: doc.group_number ?? "",
            rx_bin: doc.rx_bin ?? "",
            plan_type: doc.plan_type ?? "",
            copay_info: doc.copay_info ?? "",
            expiration_date: doc.expiration_date ?? "",
            notes: doc.notes ?? "",
            google_drive_link: doc.google_drive_link ?? "",
          }
        : presetType
          ? { ...blank(), document_type: presetType, title: typeLabel(presetType) }
          : blank(),
    );
    setColors({
      colorHex: doc?.card_color_hex || "#C68B59",
      endHex: doc?.card_gradient_end_hex || "#8C5A32",
    });
    setOpen(true);
  }
  function select(file: File, side: "front" | "back") {
    try {
      validateDocument(file);
      if (side === "front") setFront(file);
      else setBack(file);
      void analyze(side === "front" ? file : front, side === "back" ? file : back);
    } catch (e) {
      toast.error(localize(e instanceof Error ? e.message : tr("Fichier invalide")));
    }
  }
  async function analyze(frontFile = front, backFile = back) {
    if (!frontFile && !backFile) {
      toast.error(tr("Veuillez importer une photo ou un PDF recto ou verso."));
      return;
    }
    setScanning(true); setProgress(0);
    try {
      const result = await scan({
        data: { ...(frontFile ? { front: frontFile } : {}), ...(backFile ? { back: backFile } : {}), documentType: form.document_type, lockType: typeLocked.current }, onProgress: setProgress,
      });
      if (result.photos.front) setFront(result.photos.front);
      if (result.photos.back) setBack(result.photos.back);
      const d = result.data;
      setForm((old) => ({
        ...fillEmptyCardFields(old, {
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
        document_type: typeLocked.current ? old.document_type : d.documentType,
      }));
      toast.success(tr("Données extraites ! Vérifiez les champs ci-dessous."));
    } catch (e) {
      toast.error(localize(e instanceof Error ? e.message : tr("L'analyse a échoué. Veuillez réessayer.")));
    } finally {
      setScanning(false);
    }
  }
  async function save() {
    if (!form.title.trim()) return;
    setBusy(true);
    const uploaded: string[] = [];
    try {
      const photo = front ? await uploadMedia(front, "wallet") : frontPath;
      if (front && photo) uploaded.push(photo);
      const photoBack = back ? await uploadMedia(back, "wallet") : backPath;
      if (back && photoBack) uploaded.push(photoBack);
      const values: Insert<"wallet_documents"> = {
        ...form,
        title: form.title.trim(),
        holder_name: form.holder_name.trim() || momName,
        document_number: form.member_id.trim(),
        card_color_hex: colors.colorHex,
        card_gradient_end_hex: colors.endHex,
        photo_path: photo,
        photo_back_path: photoBack,
      };
      if (editing) await update.mutateAsync({ id: editing.id, values });
      else await insert.mutateAsync(values);
      if (editing?.photo_path && editing.photo_path !== photo)
        await removeMedia(editing.photo_path);
      if (editing?.photo_back_path && editing.photo_back_path !== photoBack)
        await removeMedia(editing.photo_back_path);
      setOpen(false);
    } catch {
      await Promise.all(uploaded.map((path) => removeMedia(path)));
      toast.error(tr("Impossible d'enregistrer la carte."));
    } finally {
      setBusy(false);
    }
  }
  const field = (key: keyof Form, label: string, type = "text") => (
    <label key={key} className="grid gap-1.5 text-sm font-medium">
      {localize(label)}
      <Input
        type={type}
        required={key === "title"}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </label>
  );
  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={tr("Portefeuille ID & Assurance")}
        subtitle={tr("Scan sur l’appareil (Photo / PDF • Recto & Verso)")}
        icon={<CreditCard />}
        action={
          <Button
            size="icon"
            className="min-h-11 min-w-11"
            aria-label={tr("Ajouter ou scanner une carte")}
            onClick={() => start()}
          >
            <Plus />
          </Button>
        }
      />
      <section className="hero-gradient rounded-3xl p-6">
        <CreditCard className="mb-4 size-8" />
        <h2 className="text-2xl">{tr("Vos essentiels santé")}</h2>
        <p className="mt-2 text-sm">{localize(rows.data?.length ?? 0)} {tr("cartes & documents")}</p>
        <Button variant="soft" className="mt-5" onClick={() => start()}>
          {tr("Ajouter / Scanner une carte")}
        </Button>
        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_ADD.map(([type, label]) => (
            <Button variant="soft" size="sm" key={type} onClick={() => start(undefined, type)}>{localize(label)}</Button>
          ))}
        </div>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        {["Tout", "Identités", "Assurances"].map((f) => (
          <Button
            key={f}
            variant={f === filter ? "default" : "outline"}
            aria-pressed={f === filter}
            onClick={() => setFilter(f)}
          >
            {localize(f)}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="icon"
          className="min-h-11 min-w-11"
          aria-label={tr("Mélanger les cartes")}
          onClick={() => {
            const ids = (rows.data ?? []).map((d) => d.id);
            for (let i = ids.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const a = ids[i], b = ids[j]; if (a && b) { ids[i] = b; ids[j] = a; }
            }
            setOrder(ids);
            toast.success(tr("Ordre mélangé"));
          }}
        >
          <Shuffle className="size-4" />
        </Button>
      </div>
      {localize(rows.isPending && (
        <div
          className="h-48 animate-pulse rounded-3xl bg-muted"
          role="status"
          aria-label={tr("Chargement des cartes")}
        />
      ))}
      {rows.isError && (
        <div role="alert" className="card-soft p-4">
          {tr("Impossible de charger les cartes.")}
          <Button variant="ghost" onClick={() => void rows.refetch()}>
            {tr("Réessayer")}
          </Button>
        </div>
      )}
      {!rows.isPending && !rows.isError && documents.length === 0 && (
        <section className="card-soft space-y-3 p-7 text-center">
          <CreditCard className="mx-auto size-9 text-primary" />
          <h2>{tr("Aucune carte dans votre portefeuille")}</h2>
          <p className="text-sm text-muted-foreground">
            {tr(
              "Scannez ou importez vos cartes ID et assurances santé (photo ou PDF) pour les garder toujours sous la main.",
            )}
          </p>
          <Button onClick={() => start()}>{tr("Ajouter / Scanner une carte")}</Button>
          <div className="flex flex-wrap gap-2">
            {QUICK_ADD.map(([type, label]) => (
              <Button variant="outline" size="sm" key={type} onClick={() => start(undefined, type)}>{localize(label)}</Button>
            ))}
          </div>
        </section>
      )}
      <div className="grid gap-4 md:grid-cols-2">
        {documents.map((doc) => (
          <article key={doc.id} className="card-soft overflow-hidden">
            <div
              className="space-y-5 rounded-2xl p-5"
              style={cardGradientStyle(
                doc.card_color_hex || "#C68B59",
                doc.card_gradient_end_hex || "#8C5A32",
              )}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs uppercase tracking-widest">
                    {typeLabel(doc.document_type)}
                  </p>
                  <h2 className="mt-2 break-words text-xl">{localize(doc.title)}</h2>
                </div>
                <CreditCard className="size-7 shrink-0" />
              </div>
              <p className="text-sm">{localize(doc.holder_name)}</p>
              {(doc.member_id || doc.document_number) && (
                <div>
                  <p className="text-xs">{tr("MEMBER ID / N°")}</p>
                  <div className="flex items-center gap-2">
                    <p className="break-all font-mono text-lg blur-md select-none">
                      {isIdCard(doc.document_type) ? "•••••••••" : localize(doc.member_id || doc.document_number)}
                    </p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="min-h-11 min-w-11"
                      aria-label={tr("Copier le numéro")}
                      disabled={isIdCard(doc.document_type)}
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(
                            doc.member_id || doc.document_number || "",
                          );
                          toast.success(localize("Copié dans le presse-papiers"));
                        } catch {
                          toast.error(localize("Impossible de copier le numéro."));
                        }
                      }}
                    >
                      <Copy className="size-4" />
                    </Button>
                  </div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-3 text-sm">
                {[
                  ["GROUPE", doc.group_number],
                  ["RxBIN", doc.rx_bin],
                  ["PLAN", doc.plan_type],
                  ["CO-PAY", doc.copay_info],
                  ["EXPIRATION", doc.expiration_date],
                ]
                  .filter(([, value]) => value)
                  .map(([label, value]) => (
                    <div key={label}>
                      <p className="text-xs">{localize(label)}</p>
                      <p className="break-words font-semibold">{localize(value)}</p>
                    </div>
                  ))}
              </div>
            </div>
            <div className="space-y-3 p-4">
              <CardVisual doc={doc} />
              <div className="flex flex-wrap gap-2">
                {doc.google_drive_link && /^https:\/\//i.test(doc.google_drive_link) && (
                  <Button asChild variant="outline">
                    <a href={doc.google_drive_link} target="_blank" rel="noopener noreferrer">
                      {tr("Drive")}</a>
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  aria-label={localize(`Modifier ${doc.title}`)}
                  onClick={() => pin.request(doc.document_type, () => start(doc))}
                >
                  <Pencil className="size-4" />
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="min-h-11 min-w-11"
                  aria-label={localize(`Supprimer ${doc.title}`)}
                  onClick={() => setDeleting(doc)}
                >
                  <Trash2 className="size-4" />
                </Button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <Dialog
        open={open}
        onOpenChange={(v) => {
          if (!locked) setOpen(v);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>
            {localize(editing ? tr("Modifier la carte") : tr("Ajouter / Scanner une carte"))}
          </DialogTitle>
          <DialogDescription>
            {tr(
              "Importez le recto et le verso. Vérifiez les données extraites avant de les enregistrer.",
            )}
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <fieldset disabled={locked} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {(["front", "back"] as const).map((side) => {
                  const label = side === "front" ? tr("Recto") : tr("Verso");
                  const selected = side === "front" ? front : back;
                  const path = side === "front" ? frontPath : backPath;
                  return (
                    <div key={side} className="space-y-2 rounded-xl border border-border p-2">
                      <p className="text-sm font-semibold">
                        {localize(label)}
                        {localize(selected || path ? " ✓" : "")}
                      </p>
                      <DocumentUpload
                        label={localize(`Img / PDF ${label}`)}
                        disabled={locked}
                        onSelect={(f) => select(f, side)}
                      />
                      <DocumentUpload
                        label={localize(`Cam ${label}`)}
                        camera
                        disabled={locked}
                        onSelect={(f) => select(f, side)}
                      />
                      {selected && (
                        <p className="break-all text-xs text-muted-foreground">
                          {tr(selected.name)}
                        </p>
                      )}
                      {path && !selected && (
                        <Button type="button" variant="ghost" onClick={() => setViewer(path)}>
                          {tr("Voir")}{" "}{localize(label.toLowerCase())}
                        </Button>
                      )}
                      {(selected || path) && (
                        <Button
                          type="button"
                          variant="ghost"
                          onClick={() => {
                            if (side === "front") {
                              setFront(null);
                              setFrontPath(null);
                            } else {
                              setBack(null);
                              setBackPath(null);
                            }
                          }}
                        >
                          {tr("Retirer")}
                        </Button>
                      )}
                    </div>
                  );
                })}
              </div>
              <Button
                type="button"
                className="w-full"
                disabled={locked || (!front && !back)}
                onClick={() => void analyze()}
              >
                {localize(scanning ? "Lecture de la carte sur l’appareil…" : "Extraire les informations de la carte")}
              </Button>
              {scanning && <div role="status" className="space-y-2 text-sm"><p>{tr("Lecture du texte sur l’appareil…","Scanning text on device…")} {progress}%</p><progress className="w-full accent-primary" max={100} value={progress}/></div>}
              {localize(field("title", "Nom de la carte / document"))}
              <label className="grid gap-1.5 text-sm font-medium">
                {tr("Type de document")}
                <select
                  value={form.document_type}
                  className="min-h-11 rounded-xl border border-border bg-background px-3"
                  onChange={(e) => { typeLocked.current = true; setForm((f) => ({ ...f, document_type: e.target.value })); }}
                >
                  {!types.some(([t]) => t === form.document_type) && (
                    <option value={form.document_type}>{typeLabel(form.document_type)}</option>
                  )}
                  {types.map(([type, label]) => (
                    <option key={type} value={type}>
                      {localize(label)}
                    </option>
                  ))}
                </select>
              </label>
              {localize(field("holder_name", "Titulaire (Policyholder Name)"))}
              <div className="grid grid-cols-2 gap-3">
                {localize(field("member_id", "Member ID / N°"))}
                {localize(field("group_number", "Group Number"))}
                {localize(field("rx_bin", "RxBIN"))}
                {localize(field("plan_type", "Plan Type"))}
                {localize(field("copay_info", "Co-pay Info"))}
                {localize(field("expiration_date", "Expiration", "date"))}
              </div>
              <ExtractedCardFields notes={form.notes} idCard={/ID|LICENSE/i.test(form.document_type)} onChange={notes => setForm(f => ({ ...f, notes }))} />
              {localize(field("google_drive_link", "Lien Google Drive", "url"))}
              <label className="grid gap-1.5 text-sm font-medium">
                {tr("Notes & Instructions")}
                <Textarea
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                />
              </label>
              <WalletCardColorPicker value={colors} onChange={setColors} />
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  {tr("Annuler")}
                </Button>
                <Button type="submit" disabled={!form.title.trim()}>
                  {localize(busy ? tr("Enregistrement…") : tr("Enregistrer"))}
                </Button>
              </div>
            </fieldset>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={!!deleting}
        onOpenChange={(v) => {
          if (!v && !remove.isPending) setDeleting(null);
        }}
      >
        <DialogContent>
          <DialogTitle>{tr("Supprimer cette carte ?")}</DialogTitle>
          <DialogDescription>
            {tr("Voulez-vous supprimer «")}{" "}{localize(deleting?.title)} {tr("» de votre portefeuille ?")}</DialogDescription>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" disabled={remove.isPending} onClick={() => setDeleting(null)}>
              {tr("Annuler")}
            </Button>
            <Button
              variant="alert"
              disabled={remove.isPending}
              onClick={async () => {
                if (!deleting) return;
                try {
                  await remove.mutateAsync(deleting.id);
                  await Promise.all([
                    removeMedia(deleting.photo_path),
                    removeMedia(deleting.photo_back_path),
                  ]);
                  setDeleting(null);
                } catch {
                  /* Mutation errors are displayed by the hook. */
                }
              }}
            >
              {tr("Supprimer")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
      {pin.prompt}
      <DocumentViewer path={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}
