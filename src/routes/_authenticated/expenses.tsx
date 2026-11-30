import { useState, useEffect, useRef } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Plus, Receipt, Pencil, Trash2, Download, Printer, Files } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DocumentUpload,
  DocumentViewer,
  validateDocument,
} from "@/components/expenses/DocumentMedia";
import { uploadMedia, removeMedia, fileToBase64 } from "@/lib/storage";
import { scanExpenseLocal } from "@/utils/localScan";
import { toIsoDate, formatDate } from "@/lib/pregnancy";
import { tr, useLang, localize } from "@/lib/i18n";

import { readFinancial, writeFinancial, csvCell } from "@/utils/financialMetadata";
import { useRows, useInsertRow, useUpdateRow, useDeleteRow, type Row, type Insert } from "@/lib/db";
import { jsPDF } from "jspdf";

export const Route = createFileRoute("/_authenticated/expenses")({
  validateSearch: (search: Record<string, unknown>): { wallet?: string } =>
    typeof search["wallet"] === "string" ? { wallet: search["wallet"] } : {},
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "Dépenses Médicales & Bébé — Maman & Bébé" },
      {
        name: "description",
        content:
          "Suivez vos dépenses santé et bébé, vos co-paiements et vos reçus avec le scan intelligent.",
      },
      { property: "og:title", content: tr("Dépenses Médicales & Bébé") },
      {
        property: "og:description",
        content: tr("Vos dépenses, factures et reçus réunis au même endroit."),
      },
    ],
  }),
  component: ExpensesPage,
});
const categories = [
  "Médicaments & Ordonnances",
  "Co-paiement & Consultations",
  "Factures Médicales",
  "Équipement Bébé",
  "Vêtements & Soins",
  "Maternité & Séjour",
  "Autre",
];
const money = (n: number) => `$${n.toFixed(2)}`;
const blank = () => ({
  title: "",
  amount: "",
  category: categories[0] ?? "Autre",
  entry_date: toIsoDate(new Date()),
  vendor_name: "",
  medication_names: "",
  itemized_details: "",
  copay_amount: "",
  tax_amount: "",
  notes: "",
  billed: "",
  covered: "",
  insurer: "",
  memberId: "",
  group: "",
  walletId: "",
  deductibleApplied: "",
});
type Form = ReturnType<typeof blank>;
function ExpensesPage() {
  useLang();
  const wallet = useRows("wallet_documents");
  const search = Route.useSearch();
  const rows = useRows("expenses", { orderBy: "entry_date" });
  const insert = useInsertRow("expenses", tr("Dépense enregistrée"));
  const update = useUpdateRow("expenses", tr("Dépense mise à jour"));
  const remove = useDeleteRow("expenses");

  const [deductibleGoal, setDeductibleGoal] = useState("");
  useEffect(() => {
    setDeductibleGoal(localStorage.getItem("fb-deductible-goal") || "");
  }, []);
  useEffect(() => {
    if (search.wallet && wallet.data) {
      const card = wallet.data.find((c) => c.id === search.wallet);
      if (card) {
        start();
        importCard(card.id);
      }
    }
  }, [search.wallet, wallet.data]);
  const [filter, setFilter] = useState("Tout");
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Row<"expenses"> | null>(null);
  const [form, setForm] = useState<Form>(blank);
  const [receiptPath, setReceiptPath] = useState<string | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [progress, setProgress] = useState(0);
  const [batchStatus, setBatchStatus] = useState<string | null>(null);
  const batchInputRef = useRef<HTMLInputElement | null>(null);
  const [viewer, setViewer] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<Row<"expenses"> | null>(null);
  const expenses = rows.data ?? [];
  const filtered = expenses.filter((e) => filter === "Tout" || e.category === filter);
  const total = filtered.reduce((sum, e) => sum + e.amount, 0);
  const copays = filtered.reduce((sum, e) => sum + (e.copay_amount ?? 0), 0);
  const chart = categories
    .map((category) => ({
      category,
      amount: filtered.filter((e) => e.category === category).reduce((sum, e) => sum + e.amount, 0),
    }))
    .filter((e) => e.amount > 0);
  const locked = busy || scanning || !!batchStatus;

  function computeCovered(billedVal: string, paidVal: string, explicitCovered: number | null): string {
    if (explicitCovered !== null && explicitCovered > 0) return explicitCovered.toFixed(2);
    const b = Number(billedVal);
    const p = Number(paidVal);
    if (billedVal !== "" && paidVal !== "" && Number.isFinite(b) && Number.isFinite(p) && b > p) {
      return (Math.round((b - p) * 100) / 100).toFixed(2);
    }
    return explicitCovered === 0 ? "0" : "";
  }

  function start(e?: Row<"expenses">) {
    setEditing(e ?? null);
    setFile(null);
    setReceiptPath(e?.receipt_path ?? null);
    setForm(
      e
        ? {
            title: e.title,
            amount: String(e.amount),
            category: e.category,
            entry_date: e.entry_date,
            vendor_name: e.vendor_name ?? "",
            medication_names: e.medication_names ?? "",
            itemized_details: e.itemized_details ?? "",
            copay_amount: String(e.copay_amount ?? ""),
            tax_amount: String(e.tax_amount ?? ""),
            notes: readFinancial(e.notes).notes,
            billed: String(readFinancial(e.notes).details.billed ?? ""),
            covered: String(readFinancial(e.notes).details.covered ?? ""),
            insurer: readFinancial(e.notes).details.insurer,
            memberId: readFinancial(e.notes).details.memberId,
            group: readFinancial(e.notes).details.group,
            walletId: readFinancial(e.notes).details.walletId,
            deductibleApplied: String(readFinancial(e.notes).details.deductibleApplied ?? ""),
          }
        : blank(),
    );
    setOpen(true);
  }
  async function select(file: File, analyze: boolean) {
    try {
      validateDocument(file);
      setFile(file);
      if (!analyze) return;
      setScanning(true);
      setProgress(0);
      const result = await scanExpenseLocal(file, setProgress);
      if (!result.ok) throw new Error(result.error);
      const d = result.data;
      const billedStr = d.billedAmount > 0 ? String(d.billedAmount) : "";
      const amountStr = d.totalAmount.toFixed(2);
      const coveredStr = computeCovered(billedStr, amountStr, d.insuranceCovered);
      setForm((old) => ({
        ...old,
        title: d.title,
        vendor_name: d.vendorName || old.vendor_name,
        entry_date: /^\d{4}-\d{2}-\d{2}$/.test(d.dateString) ? d.dateString : old.entry_date,
        category: categories.includes(d.category) ? d.category : old.category,
        amount: amountStr,
        billed: billedStr,
        covered: coveredStr,
        copay_amount: d.copayAmount === null ? "" : String(d.copayAmount),
        medication_names: d.medicationNames,
        itemized_details: d.itemizedDetails,
        tax_amount: String(d.taxAmount),
      }));
      toast.success(tr("Facture analysée ! Vérifiez et enregistrez."));
    } catch (error) {
      toast.error(
        localize(error instanceof Error ? error.message : tr("L'analyse a échoué. Veuillez réessayer.")),
      );
    } finally {
      setScanning(false);
    }
  }

  async function importBatch(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    let savedCount = 0;
    let failedCount = 0;
    const defaultCard = wallet.data?.find((c) => c.document_type === "INSURANCE") || wallet.data?.[0];

    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      if (!f) continue;
      setBatchStatus(`${i + 1} / ${files.length} : ${f.name}`);
      try {
        validateDocument(f);
        const result = await scanExpenseLocal(f);
        if (!result.ok) throw new Error(result.error);
        const d = result.data;
        const uploaded = await uploadMedia(f, "receipts");
        const billedNum = d.billedAmount > 0 ? d.billedAmount : null;
        const paidNum = Number.isFinite(d.totalAmount) ? d.totalAmount : 0;
        const coveredNum =
          d.insuranceCovered !== null && d.insuranceCovered > 0
            ? d.insuranceCovered
            : billedNum !== null && billedNum > paidNum
              ? Math.round((billedNum - paidNum) * 100) / 100
              : null;

        const values: Insert<"expenses"> = {
          title: (d.title || f.name.replace(/\.\w+$/, "")).trim(),
          amount: paidNum,
          category: categories.includes(d.category) ? d.category : categories[0] ?? "Autre",
          entry_date: /^\d{4}-\d{2}-\d{2}$/.test(d.dateString) ? d.dateString : toIsoDate(new Date()),
          vendor_name: d.vendorName || "",
          medication_names: d.medicationNames || "",
          itemized_details: d.itemizedDetails || "",
          copay_amount: Number(d.copayAmount || 0),
          tax_amount: Number(d.taxAmount || 0),
          receipt_path: uploaded,
          notes: writeFinancial("", {
            billed: billedNum,
            covered: coveredNum,
            insurer: defaultCard?.title || "",
            memberId: defaultCard?.member_id || defaultCard?.document_number || "",
            group: defaultCard?.group_number || "",
            walletId: defaultCard?.id || "",
            deductibleApplied: 0,
          }),
        };
        await insert.mutateAsync(values);
        savedCount++;
      } catch {
        failedCount++;
      }
    }
    setBatchStatus(null);
    if (batchInputRef.current) batchInputRef.current.value = "";
    if (savedCount > 0) {
      toast.success(
        localize(
          `${savedCount} facture(s) importée(s) et enregistrée(s)${failedCount > 0 ? ` (${failedCount} échec)` : ""} !`,
        ),
      );
    } else {
      toast.error(tr("Aucune facture n'a pu être importée."));
    }
  }

  async function save() {
    if (
      !form.title.trim() ||
      !form.amount.trim() ||
      !Number.isFinite(Number(form.amount)) ||
      Number(form.amount) < 0 ||
      [form.billed, form.covered, form.copay_amount, form.tax_amount, form.deductibleApplied].some(
        (n) => n !== "" && (!Number.isFinite(Number(n)) || Number(n) < 0),
      )
    ) {
      toast.error(tr("Renseignez un titre et un montant valide."));
      return;
    }
    setBusy(true);
    let uploaded: string | null = null;
    try {
      if (file) uploaded = await uploadMedia(file, "receipts");
      const { billed, covered, insurer, memberId, group, walletId, deductibleApplied, ...baseForm } = form;
      const values: Insert<"expenses"> = {
        ...baseForm,
        notes: writeFinancial(form.notes, {
          billed: billed === "" ? null : Number(billed),
          covered: covered === "" ? null : Number(covered),
          insurer,
          memberId,
          group,
          walletId,
          deductibleApplied: Number(deductibleApplied || 0),
        }),
        title: form.title.trim(),
        amount: Number(form.amount),
        copay_amount: Number(form.copay_amount || 0),
        tax_amount: Number(form.tax_amount || 0),
        receipt_path: uploaded ?? receiptPath,
      };
      if (editing) await update.mutateAsync({ id: editing.id, values });
      else await insert.mutateAsync(values);
      if (editing?.receipt_path && editing.receipt_path !== values.receipt_path)
        await removeMedia(editing.receipt_path);
      setOpen(false);
    } catch {
      if (uploaded) await removeMedia(uploaded);
      toast.error(tr("Impossible d'enregistrer la dépense."));
    } finally {
      setBusy(false);
    }
  }
  function importCard(id: string) {
    const card = wallet.data?.find((c) => c.id === id);
    if (!card) return;
    setForm((f) => ({
      ...f,
      walletId: id,
      insurer: card.title,
      memberId: card.member_id || card.document_number || "",
      group: card.group_number || "",
    }));
  }
  const summary = expenses.reduce(
    (s, e) => {
      const d = readFinancial(e.notes).details;
      return {
        billed: s.billed + (d.billed ?? 0),
        covered: s.covered + (d.covered ?? 0),
        copay: s.copay + (e.copay_amount ?? 0),
        paid: s.paid + e.amount,
        deductible: s.deductible + (d.deductibleApplied ?? 0),
        missing: s.missing + (d.billed === null || d.covered === null ? 1 : 0),
      };
    },
    { billed: 0, covered: 0, copay: 0, paid: 0, deductible: 0, missing: 0 },
  );
  function exportSummary(kind: "csv" | "print") {
    const header = [
      tr("Date", "Date"),
      tr("Prestataire", "Provider"),
      tr("Service / médicament", "Service / medication"),
      tr("Facturé ($)", "Billed ($)"),
      tr("Assurance ($)", "Insurance ($)"),
      tr("Co-paiement ($)", "Co-pay ($)"),
      tr("Payé de votre poche ($)", "Out-of-pocket paid ($)"),
      tr("Assureur", "Insurer"),
      tr("Member ID", "Member ID"),
      tr("Groupe", "Group"),
    ];
    const data = expenses.map((e) => {
      const d = readFinancial(e.notes).details;
      return [
        e.entry_date,
        e.vendor_name || e.title,
        e.medication_names || e.title,
        d.billed,
        d.covered,
        e.copay_amount,
        e.amount,
        d.insurer,
        d.memberId,
        d.group,
      ];
    });
    if (kind === "csv") {
      const blob = new Blob(["\ufeff" + [header, ...data].map((r) => r.map(csvCell).join(",")).join("\r\n")], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `F&B-HSA-FSA-${toIsoDate(new Date())}.csv`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } else {
      const pdf = new jsPDF();
      let y = 20;
      const line = (text: string) => {
        for (const part of pdf.splitTextToSize(text, 175) as string[]) {
          if (y > 275) {
            pdf.addPage();
            y = 20;
          }
          pdf.text(part, 18, y);
          y += 7;
        }
      };
      pdf.setFontSize(12);
      line(tr("F&B — Résumé HSA / FSA", "F&B — HSA / FSA summary"));
      line(
        `${tr("Facturé", "Billed")}: ${money(summary.billed)} | ${tr("Assurance", "Insurance")}: ${money(summary.covered)} | ${tr("Co-paiements", "Co-pays")}: ${money(summary.copay)} | ${tr("Payé", "Paid")}: ${money(summary.paid)}`,
      );
      line(
        tr(
          "Vérifiez votre admissibilité HSA/FSA auprès de votre régime.",
          "Check HSA/FSA eligibility with your plan.",
        ),
      );
      data.forEach((r) => {
        line(r.map((v) => String(v ?? "—")).join(" | "));
        y += 4;
      });
      pdf.save(`F&B-HSA-FSA-${toIsoDate(new Date())}.pdf`);
    }
  }
  const field = (key: keyof Form, label: string, type = "text") => (
    <label className="grid gap-1.5 text-sm font-medium" key={key}>
      {localize(label)}
      <Input
        value={form[key]}
        type={type}
        {...(type === "number" ? { min: 0, step: "0.01" } : {})}
        required={key === "title" || key === "amount" || key === "entry_date"}
        onChange={(e) => {
          const val = e.target.value;
          setForm((f) => {
            const next = { ...f, [key]: val };
            if (key === "billed" || key === "amount") {
              const autoCov = computeCovered(
                key === "billed" ? val : next.billed,
                key === "amount" ? val : next.amount,
                null,
              );
              if (autoCov !== "") next.covered = autoCov;
            }
            return next;
          });
        }}
      />
    </label>
  );
  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={tr("Dépenses Médicales & Bébé")}
        subtitle={localize(`${expenses.length} reçus & factures suivis`)}
        icon={<Receipt />}
        action={
          <Button
            size="icon"
            className="min-h-11 min-w-11"
            aria-label={tr("Ajouter une dépense")}
            onClick={() => start()}
          >
            <Plus />
          </Button>
        }
      />
      <section className="space-y-4 border-y border-border py-5">
        <h2 className="text-lg">{tr("Résumé médical · HSA / FSA", "Medical summary · HSA / FSA")}</h2>
        <dl className="grid grid-cols-2 gap-4 sm:grid-cols-4">
          {[
            [tr("Facturé", "Billed"), summary.billed],
            [tr("Assurance", "Insurance covered"), summary.covered],
            [tr("Co-paiements", "Co-pays"), summary.copay],
            [tr("Payé de votre poche", "Out-of-pocket paid"), summary.paid],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="text-xl font-semibold">{money(Number(value))}</dd>
            </div>
          ))}
        </dl>
        {summary.missing > 0 && (
          <p className="text-xs text-muted-foreground">
            {tr(
              "Facturation / assurance non renseignées pour certains reçus.",
              "Billed / covered amounts are missing for some receipts.",
            )}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => exportSummary("csv")}>
            <Download className="size-4" />
            CSV HSA/FSA
          </Button>
          <Button variant="outline" onClick={() => exportSummary("print")}>
            <Printer className="size-4" />
            {tr("Résumé imprimable", "Printable summary")}
          </Button>
        </div>
        <label className="grid max-w-xs gap-1 text-sm">
          {tr("Franchise annuelle ($)", "Annual deductible ($)")}
          <Input
            type="number"
            min="0"
            step="0.01"
            value={deductibleGoal}
            onChange={(e) => {
              setDeductibleGoal(e.target.value);
              localStorage.setItem("fb-deductible-goal", e.target.value);
            }}
          />
        </label>
        {Number(deductibleGoal) > 0 && (
          <div className="space-y-1">
            <progress
              className="h-3 w-full accent-primary"
              max={Number(deductibleGoal)}
              value={Math.min(summary.deductible, Number(deductibleGoal))}
            />
            <p className="text-sm">
              {money(summary.deductible)} / {money(Number(deductibleGoal))} ·{" "}
              {tr("appliqués à la franchise", "applied to deductible")}
            </p>
          </div>
        )}
      </section>
      <section className="hero-gradient space-y-4 rounded-3xl p-6">
        <p className="text-sm">{localize(filter === "Tout" ? tr("Total Dépenses Bébé & Santé") : filter)}</p>
        <p className="font-display text-4xl font-bold">{localize(money(total))}</p>
        {localize(
          copays > 0 && (
            <p className="text-sm">
              {tr("Dont co-paiements :")} {localize(money(copays))}
            </p>
          ),
        )}
        <div className="grid grid-cols-2 gap-2">
          <Button variant="soft" disabled={locked} onClick={() => start()}>
            {tr("Ajouter une dépense")}
          </Button>
          <Button variant="soft" disabled={locked} onClick={() => start()}>
            {tr("Scanner un reçu")}
          </Button>
          <Button
            variant="soft"
            className="col-span-2"
            disabled={locked}
            onClick={() => batchInputRef.current?.click()}
          >
            <Files className="mr-1.5 size-4" />
            {tr("Importer plusieurs factures (lot)", "Batch import multiple bills")}
          </Button>
          <input
            ref={batchInputRef}
            type="file"
            multiple
            accept="application/pdf,image/*"
            className="hidden"
            onChange={(e) => void importBatch(e.target.files)}
          />
        </div>
        {batchStatus && (
          <p role="status" className="text-sm font-medium text-primary">
            {tr("Importation en cours :")} {batchStatus}
          </p>
        )}
      </section>
      <div className="flex flex-wrap gap-2" aria-label={tr("Filtrer par catégorie")}>
        {["Tout", ...categories].map((c) => (
          <Button
            key={c}
            className="min-h-11 shrink-0"
            variant={filter === c ? "default" : "outline"}
            aria-pressed={filter === c}
            onClick={() => setFilter(c)}
          >
            {localize(c === "Tout" ? `Tout (${expenses.length})` : c)}
          </Button>
        ))}
      </div>
      {chart.length > 0 && (
        <section className="card-soft -my-2 px-3 py-2">
          <h2 className="mb-1 text-base">{tr("Répartition des dépenses")}</h2>
          <div
            className="h-36"
            role="img"
            aria-label={localize(chart.map((c) => `${c.category} : ${money(c.amount)}`).join(", "))}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} layout="vertical" margin={{ top: 0, bottom: 0, left: 0, right: 12 }}>
                <XAxis type="number" tickFormatter={money} tick={{ fontSize: 10 }} />
                <YAxis dataKey="category" type="category" width={120} tick={{ fontSize: 10 }} />
                <Tooltip
                  formatter={(value) => money(Number(value))}
                  contentStyle={{
                    background: "var(--card)",
                    color: "var(--foreground)",
                    borderColor: "var(--border)",
                    borderRadius: 12,
                  }}
                />
                <Bar dataKey="amount" name={tr("Dépenses")} fill="var(--chart-1)" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}
      {localize(
        rows.isPending && (
          <div
            role="status"
            className="h-28 animate-pulse rounded-2xl bg-muted"
            aria-label={tr("Chargement des dépenses")}
          />
        ),
      )}
      {rows.isError && (
        <div role="alert" className="card-soft p-5">
          {tr("Impossible de charger les dépenses.")}
          <Button variant="ghost" onClick={() => void rows.refetch()}>
            {tr("Réessayer")}
          </Button>
        </div>
      )}
      {!rows.isPending && !rows.isError && filtered.length === 0 && (
        <section className="card-soft space-y-3 p-8 text-center">
          <Receipt className="mx-auto text-primary" />
          <h2>{tr("Aucune dépense enregistrée")}</h2>
          <p className="text-sm text-muted-foreground">
            {tr(
              "Scannez une facture PDF, une ordonnance ou un ticket photo sur l’appareil pour extraire automatiquement les détails, médicaments et co-paiements !",
            )}
          </p>
          <Button onClick={() => start()}>{tr("Ajouter une dépense")}</Button>
        </section>
      )}
      <div className="space-y-3">
        {filtered.map((e) => (
          <article key={e.id} className="card-soft space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="break-words text-lg">{localize(e.title)}</h2>
                {localize(e.vendor_name && <p className="text-sm text-muted-foreground">{localize(e.vendor_name)}</p>)}
                <p className="text-xs text-muted-foreground">
                  {localize(e.category)} • {localize(formatDate(e.entry_date))}
                </p>
              </div>
              <strong className="shrink-0 text-primary">{localize(money(e.amount))}</strong>
            </div>
            <dl className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">{tr("Assurance payée ($)", "Insurance paid ($)")}</dt>
                <dd className="font-semibold">
                  {readFinancial(e.notes).details.covered === null
                    ? "—"
                    : money(readFinancial(e.notes).details.covered ?? 0)}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">{tr("Payé de votre poche ($)", "Out-of-pocket paid ($)")}</dt>
                <dd className="font-semibold">{money(e.amount)}</dd>
              </div>
            </dl>
            {localize(
              e.medication_names && (
                <p className="text-sm">
                  {tr("Médicaments :")} {localize(e.medication_names)}
                </p>
              ),
            )}
            {localize(
              !!e.copay_amount && (
                <p className="text-sm">
                  {tr("Co-pay :")} {localize(money(e.copay_amount))}
                </p>
              ),
            )}
            {localize(
              !!e.tax_amount && (
                <p className="text-sm">
                  {tr("Taxe :")} {localize(money(e.tax_amount))}
                </p>
              ),
            )}
            {e.itemized_details && (
              <details className="text-sm">
                <summary className="min-h-11 cursor-pointer py-3 text-primary">
                  {tr("Lignes détaillées extraites")}
                </summary>
                <p className="whitespace-pre-wrap">{localize(e.itemized_details)}</p>
              </details>
            )}
            {readFinancial(e.notes).notes && (
              <p className="whitespace-pre-wrap text-sm text-muted-foreground">{readFinancial(e.notes).notes}</p>
            )}
            <div className="flex gap-2">
              {e.receipt_path && (
                <Button variant="soft" onClick={() => setViewer(e.receipt_path)}>
                  {tr("Voir le reçu")}
                </Button>
              )}
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                aria-label={localize(`Modifier ${e.title}`)}
                onClick={() => start(e)}
              >
                <Pencil className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="min-h-11 min-w-11"
                aria-label={localize(`Supprimer ${e.title}`)}
                onClick={() => setDeleting(e)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          </article>
        ))}
      </div>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          if (!locked) setOpen(value);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogTitle>{localize(editing ? tr("Modifier la dépense") : tr("Ajouter une dépense"))}</DialogTitle>
          <DialogDescription>
            {tr("Importez un reçu, puis vérifiez les informations avant d’enregistrer.")}
          </DialogDescription>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void save();
            }}
          >
            <fieldset disabled={locked} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <DocumentUpload
                  label={tr("PDF / Photo")}
                  disabled={locked}
                  onSelect={(f) => void select(f, true)}
                />
                <DocumentUpload
                  label={tr("Caméra")}
                  camera
                  disabled={locked}
                  onSelect={(f) => void select(f, true)}
                />
                <DocumentUpload
                  label={tr("Joindre sans analyser")}
                  disabled={locked}
                  onSelect={(f) => void select(f, false)}
                />
              </div>
              {scanning && (
                <p role="status" className="text-sm text-primary">
                  {tr("Analyse du reçu en cours…")} {progress}%
                  <progress className="mt-2 w-full accent-primary" max={100} value={progress} />
                </p>
              )}
              {localize(
                file && (
                  <p className="break-all text-sm">
                    {tr("Reçu :")} {tr(file.name)}
                  </p>
                ),
              )}
              {(file || receiptPath) && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => {
                    setFile(null);
                    setReceiptPath(null);
                  }}
                >
                  {tr("Retirer le reçu")}
                </Button>
              )}
              <label className="grid gap-1.5 text-sm">
                {tr("Importer du portefeuille", "Import from Wallet")}
                <select
                  aria-label={tr("Importer du portefeuille", "Import from Wallet")}
                  className="min-h-11 rounded-lg border border-border bg-background px-3"
                  value={form.walletId}
                  onChange={(e) => importCard(e.target.value)}
                >
                  <option value="">{tr("Choisir une carte", "Select a card")}</option>
                  {(wallet.data || []).map((c) => (
                    <option value={c.id} key={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              {form.walletId && (
                <div className="grid gap-2 sm:grid-cols-3">
                  {field("insurer", tr("Assureur / carte", "Insurer / card"))}
                  {field("memberId", "Member ID")}
                  {field("group", tr("Groupe", "Group"))}
                </div>
              )}
              {localize(field("title", "Titre de la dépense"))}
              {localize(field("vendor_name", "Clinique / Pharmacie / Magasin"))}
              <label className="grid gap-1.5 text-sm font-medium">
                {tr("Catégorie")}
                <select
                  className="min-h-11 rounded-xl border border-border bg-background px-3"
                  value={form.category}
                  onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                >
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {tr(c)}
                    </option>
                  ))}
                </select>
              </label>
              {localize(field("entry_date", "Date", "date"))}
              <div className="grid grid-cols-2 gap-2">
                {field("billed", tr("Facturé ($)", "Total billed ($)"), "number")}
                {field("covered", tr("Assurance couverte ($)", "Insurance covered ($)"), "number")}
                {localize(field("amount", tr("Payé de votre poche ($)", "Out-of-pocket paid ($)"), "number"))}
                {localize(field("copay_amount", "Co-pay ($)", "number"))}
                {localize(field("tax_amount", "Taxe ($)", "number"))}
              </div>
              {field("deductibleApplied", tr("Appliqué à la franchise ($)", "Applied to deductible ($)"), "number")}
              {localize(field("medication_names", "Médicaments / Ordonnance"))}
              {(
                [
                  ["itemized_details", "Lignes détaillées extraites"],
                  ["notes", "Notes complémentaires"],
                ] as const
              ).map(([key, label]) => (
                <label key={key} className="grid gap-1.5 text-sm font-medium">
                  {localize(label)}
                  <Textarea
                    value={form[key]}
                    onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
                  />
                </label>
              ))}
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                  {tr("Annuler")}
                </Button>
                <Button type="submit">{localize(busy ? tr("Enregistrement…") : tr("Enregistrer"))}</Button>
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
          <DialogTitle>{tr("Supprimer cette dépense ?")}</DialogTitle>
          <DialogDescription>
            {tr("Voulez-vous supprimer «")} {localize(deleting?.title)} {tr("» de")}{" "}
            {localize(money(deleting?.amount ?? 0))} ?
          </DialogDescription>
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
                  await removeMedia(deleting.receipt_path);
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
      <DocumentViewer path={viewer} onClose={() => setViewer(null)} />
    </div>
  );
}
