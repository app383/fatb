import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Download,
  Edit3,
  Eye,
  FileText,
  Files,
  ImagePlus,
  Loader2,
  Plus,
  Printer,
  ReceiptText,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppStore } from '../store/useAppStore';
import type { ExpenseCategory, ExpenseItem } from '../types/app';
import { exportExpensesPdf } from '../lib/localEngines';
import { formatCurrency, formatDateLocalized, t, todayYmd } from '../lib/i18n';
import { ModalSheet } from '../components/BrandEmblem';

interface CategoryMeta {
  id: ExpenseCategory;
  labelFr: string;
  labelEn: string;
  shortFr: string;
  shortEn: string;
}

const EXPENSE_CATEGORIES: CategoryMeta[] = [
  {
    id: 'medication_prescriptions',
    labelFr: 'Médicaments & Ordonnances',
    labelEn: 'Medication & Prescriptions',
    shortFr: 'Pharmacie',
    shortEn: 'Pharmacy',
  },
  {
    id: 'copayments_consultations',
    labelFr: 'Copays & Consultations',
    labelEn: 'Copayments & Consultations',
    shortFr: 'Clinique / Médecin',
    shortEn: 'Clinic / Doctor',
  },
  {
    id: 'medical_bills',
    labelFr: 'Factures Médicales',
    labelEn: 'Medical Bills',
    shortFr: 'Factures',
    shortEn: 'Medical Bills',
  },
  {
    id: 'maternity_hospital',
    labelFr: 'Maternité & Séjour Hôpital',
    labelEn: 'Maternity & Hospital Stay',
    shortFr: 'Maternité',
    shortEn: 'Hospital Stay',
  },
  {
    id: 'baby_equipment',
    labelFr: 'Équipement Bébé',
    labelEn: 'Baby Equipment',
    shortFr: 'Équipement',
    shortEn: 'Equipment',
  },
  {
    id: 'clothing_care',
    labelFr: 'Vêtements & Soins Bébé',
    labelEn: 'Clothing & Care',
    shortFr: 'Vêtements & Soins',
    shortEn: 'Clothing & Care',
  },
  {
    id: 'other',
    labelFr: 'Autre',
    labelEn: 'Other',
    shortFr: 'Autre',
    shortEn: 'Other',
  },
];

function getCategoryLabel(cat: ExpenseCategory, lang: 'fr' | 'en'): string {
  const found = EXPENSE_CATEGORIES.find((c) => c.id === cat);
  if (!found) return cat;
  return lang === 'fr' ? found.labelFr : found.labelEn;
}

interface ReviewDraft {
  id: string;
  fileName: string;
  mimeType: string;
  receiptDataUrl: string;
  base64Payload: string;
  status: 'queued' | 'processing' | 'ready' | 'error';
  errorMessage?: string;
  provider: string;
  facilitySubtitle: string;
  date: string;
  description: string;
  billedAmount: string;
  insurancePaid: string;
  copay: string;
  outOfPocket: string;
  lineItemsText: string;
  category: ExpenseCategory;
  hsaEligible: boolean;
}

async function prepareReceiptFile(file: File): Promise<{
  dataUrl: string;
  base64Payload: string;
  mimeType: string;
}> {
  const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');

  if (isPdf) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read PDF file.'));
      reader.readAsDataURL(file);
    });
    const base64Payload = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
    return { dataUrl, base64Payload, mimeType: 'application/pdf' };
  }

  // Compress large camera images smoothly for fast Gemini Vision upload + compact storage
  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.readAsDataURL(file);
  });

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Image decode failed'));
      el.src = rawDataUrl;
    });

    const maxEdge = 1400;
    const scale = Math.min(1, maxEdge / Math.max(img.width || 1, img.height || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const compressedUrl = canvas.toDataURL('image/jpeg', 0.8);
      const base64Payload = compressedUrl.split(',')[1] || '';
      return { dataUrl: compressedUrl, base64Payload, mimeType: 'image/jpeg' };
    }
  } catch {
    // Fall back to original file bytes if canvas decode is unsupported (e.g., HEIC)
  }

  const mimeType = file.type || 'image/jpeg';
  const base64Payload = rawDataUrl.includes(',') ? rawDataUrl.split(',')[1] : rawDataUrl;
  return { dataUrl: rawDataUrl, base64Payload, mimeType };
}

async function callGeminiReceiptExtractor(params: {
  base64Data: string;
  mimeType: string;
  fileName: string;
  lang: 'fr' | 'en';
}) {
  const res = await fetch('/api/extract-receipt', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(payload?.error || `Extraction failed (HTTP ${res.status})`);
  }
  return payload.extracted as {
    provider: string;
    facilitySubtitle: string;
    date: string;
    description: string;
    billedAmount: number;
    insurancePaid: number;
    copay: number;
    outOfPocket: number;
    lineItems: string[];
    category: ExpenseCategory;
    hsaEligible: boolean;
  };
}

export function ExpensesScreen({ store }: { store: AppStore }) {
  const { lang, data, activePartner, updateData, showToast } = store;

  // Category filter & expanded line-item tracking
  const [activeCategory, setActiveCategory] = useState<'all' | ExpenseCategory>('all');
  const [expandedItems, setExpandedItems] = useState<Record<string, boolean>>({});
  const [retagOpenId, setRetagOpenId] = useState<string | null>(null);

  // Manual Add / Edit Expense Modal
  const [manualOpen, setManualOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<ExpenseItem | null>(null);
  const [mDate, setMDate] = useState(todayYmd());
  const [mProvider, setMProvider] = useState('');
  const [mFacility, setMFacility] = useState('');
  const [mDescription, setMDescription] = useState('');
  const [mCategory, setMCategory] = useState<ExpenseCategory>('medical_bills');
  const [mBilled, setMBilled] = useState('');
  const [mInsurance, setMInsurance] = useState('');
  const [mCopay, setMCopay] = useState('');
  const [mOop, setMOop] = useState('');
  const [mLineItems, setMLineItems] = useState('');
  const [mHsa, setMHsa] = useState(true);
  const [mReceiptDataUrl, setMReceiptDataUrl] = useState<string | undefined>(undefined);
  const [mReceiptMime, setMReceiptMime] = useState<string | undefined>(undefined);
  const [mReceiptName, setMReceiptName] = useState<string | undefined>(undefined);

  // Single Scan & Batch Import Queue State
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batchMode, setBatchMode] = useState<'single' | 'batch'>('single');
  const [drafts, setDrafts] = useState<ReviewDraft[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtractingQueue, setIsExtractingQueue] = useState(false);

  // Receipt Viewer Modal
  const [viewingReceipt, setViewingReceipt] = useState<{
    title: string;
    subtitle?: string;
    dataUrl: string;
    mimeType?: string;
    fileName?: string;
  } | null>(null);

  const singleFileInputRef = useRef<HTMLInputElement | null>(null);
  const batchFileInputRef = useRef<HTMLInputElement | null>(null);

  // Live financial totals across all expenses
  const totals = useMemo(() => {
    return data.expenses.reduce(
      (acc, e) => {
        acc.billed += e.billedAmount;
        acc.insurance += e.insurancePaid;
        acc.copay += e.copay;
        acc.oop += e.outOfPocket;
        if (e.hsaEligible) acc.hsaTotal += e.outOfPocket;
        return acc;
      },
      { billed: 0, insurance: 0, copay: 0, oop: 0, hsaTotal: 0 },
    );
  }, [data.expenses]);

  const hsaGoal = data.profile.hsaGoal || 2500;
  const hsaPercent = Math.min(100, Math.round((totals.hsaTotal / Math.max(1, hsaGoal)) * 100));

  // Category counts for one-click filter pills
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: data.expenses.length };
    EXPENSE_CATEGORIES.forEach((c) => {
      counts[c.id] = 0;
    });
    data.expenses.forEach((e) => {
      counts[e.category] = (counts[e.category] ?? 0) + 1;
    });
    return counts;
  }, [data.expenses]);

  // Filtered ledger entries
  const filteredExpenses = useMemo(() => {
    const list =
      activeCategory === 'all'
        ? data.expenses
        : data.expenses.filter((e) => e.category === activeCategory);
    return [...list].sort((a, b) => b.date.localeCompare(a.date));
  }, [data.expenses, activeCategory]);

  // Horizontal bar chart data (Out-of-pocket & total breakdown by category)
  const breakdownData = useMemo(() => {
    return EXPENSE_CATEGORIES.map((c) => {
      const matches = data.expenses.filter((e) => e.category === c.id);
      const oop = Number(matches.reduce((s, e) => s + e.outOfPocket, 0).toFixed(2));
      const billed = Number(matches.reduce((s, e) => s + e.billedAmount, 0).toFixed(2));
      return {
        id: c.id,
        name: lang === 'fr' ? c.labelFr : c.labelEn,
        oop,
        billed,
      };
    }).filter((row) => row.oop > 0 || row.billed > 0);
  }, [data.expenses, lang]);

  // -------------------------------------------------------------------------
  // Manual Add / Edit Handlers
  // -------------------------------------------------------------------------
  const openManualAdd = () => {
    setEditingExpense(null);
    setMDate(todayYmd());
    setMProvider('');
    setMFacility('');
    setMDescription('');
    setMCategory('medical_bills');
    setMBilled('');
    setMInsurance('');
    setMCopay('');
    setMOop('');
    setMLineItems('');
    setMHsa(true);
    setMReceiptDataUrl(undefined);
    setMReceiptMime(undefined);
    setMReceiptName(undefined);
    setManualOpen(true);
  };

  const openManualEdit = (exp: ExpenseItem) => {
    setEditingExpense(exp);
    setMDate(exp.date);
    setMProvider(exp.provider);
    setMFacility(exp.facilitySubtitle ?? '');
    setMDescription(exp.description);
    setMCategory(exp.category);
    setMBilled(String(exp.billedAmount));
    setMInsurance(String(exp.insurancePaid));
    setMCopay(String(exp.copay));
    setMOop(String(exp.outOfPocket));
    setMLineItems((exp.lineItems ?? []).join('\n'));
    setMHsa(exp.hsaEligible);
    setMReceiptDataUrl(exp.receiptDataUrl);
    setMReceiptMime(exp.receiptMimeType);
    setMReceiptName(exp.receiptFileName);
    setManualOpen(true);
  };

  const handleManualReceiptAttach = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const prepared = await prepareReceiptFile(file);
      setMReceiptDataUrl(prepared.dataUrl);
      setMReceiptMime(prepared.mimeType);
      setMReceiptName(file.name);
      showToast(lang === 'fr' ? 'Justificatif joint' : 'Receipt attached', 'success');
    } catch {
      showToast(lang === 'fr' ? 'Impossible de lire le fichier' : 'Could not read file', 'alert');
    }
    e.target.value = '';
  };

  const handleSaveManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mProvider.trim()) return;
    const billedNum = Math.max(0, Number(mBilled) || 0);
    const insNum = Math.max(0, Number(mInsurance) || 0);
    const copayNum = Math.max(0, Number(mCopay) || 0);
    const oopNum = mOop !== '' ? Math.max(0, Number(mOop) || 0) : Math.max(0, billedNum - insNum);
    const parsedItems = mLineItems
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (editingExpense) {
      updateData((d) => ({
        ...d,
        expenses: d.expenses.map((item) =>
          item.id === editingExpense.id
            ? {
                ...item,
                date: mDate,
                provider: mProvider.trim(),
                facilitySubtitle: mFacility.trim() || undefined,
                description: mDescription.trim() || getCategoryLabel(mCategory, lang),
                category: mCategory,
                billedAmount: billedNum,
                insurancePaid: insNum,
                copay: copayNum,
                outOfPocket: oopNum,
                hsaEligible: mHsa,
                lineItems: parsedItems.length ? parsedItems : undefined,
                receiptDataUrl: mReceiptDataUrl,
                receiptMimeType: mReceiptMime,
                receiptFileName: mReceiptName,
              }
            : item,
        ),
      }));
      showToast(lang === 'fr' ? 'Dépense mise à jour' : 'Expense updated', 'success');
    } else {
      const next: ExpenseItem = {
        id: `exp-${Date.now()}`,
        date: mDate,
        provider: mProvider.trim(),
        facilitySubtitle: mFacility.trim() || undefined,
        description: mDescription.trim() || getCategoryLabel(mCategory, lang),
        category: mCategory,
        billedAmount: billedNum,
        insurancePaid: insNum,
        copay: copayNum,
        outOfPocket: oopNum,
        hsaEligible: mHsa,
        lineItems: parsedItems.length ? parsedItems : undefined,
        receiptDataUrl: mReceiptDataUrl,
        receiptMimeType: mReceiptMime,
        receiptFileName: mReceiptName,
        addedBy: activePartner,
      };
      updateData((d) => ({ ...d, expenses: [next, ...d.expenses] }));
      showToast(lang === 'fr' ? 'Dépense ajoutée au registre' : 'Expense added to ledger', 'success');
    }
    setManualOpen(false);
  };

  // -------------------------------------------------------------------------
  // Gemini Vision Single Scan & Batch Import Queue Handlers
  // -------------------------------------------------------------------------
  const processDraftItem = async (draft: ReviewDraft) => {
    setDrafts((prev) =>
      prev.map((d) => (d.id === draft.id ? { ...d, status: 'processing', errorMessage: undefined } : d)),
    );
    try {
      const extracted = await callGeminiReceiptExtractor({
        base64Data: draft.base64Payload,
        mimeType: draft.mimeType,
        fileName: draft.fileName,
        lang,
      });

      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draft.id
            ? {
                ...d,
                status: 'ready',
                provider: extracted.provider,
                facilitySubtitle: extracted.facilitySubtitle,
                date: extracted.date,
                description: extracted.description,
                billedAmount: String(extracted.billedAmount),
                insurancePaid: String(extracted.insurancePaid),
                copay: String(extracted.copay),
                outOfPocket: String(extracted.outOfPocket),
                lineItemsText: extracted.lineItems.join('\n'),
                category: extracted.category,
                hsaEligible: extracted.hsaEligible,
              }
            : d,
        ),
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Extraction failed';
      setDrafts((prev) =>
        prev.map((d) =>
          d.id === draft.id
            ? {
                ...d,
                status: 'error',
                errorMessage: message,
              }
            : d,
        ),
      );
    }
  };

  const enqueueFiles = async (fileList: FileList | File[], mode: 'single' | 'batch') => {
    const files = Array.from(fileList).filter((f) =>
      f.type.startsWith('image/') || f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf'),
    );
    if (files.length === 0) {
      showToast(
        lang === 'fr'
          ? 'Veuillez sélectionner une image (JPG/PNG/WebP) ou un PDF.'
          : 'Please select an image (JPG/PNG/WebP) or PDF bill.',
        'alert',
      );
      return;
    }

    setBatchMode(mode);
    setBatchModalOpen(true);
    setIsExtractingQueue(true);

    const newDrafts: ReviewDraft[] = [];
    for (const file of files) {
      try {
        const prepared = await prepareReceiptFile(file);
        newDrafts.push({
          id: `draft-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          fileName: file.name,
          mimeType: prepared.mimeType,
          receiptDataUrl: prepared.dataUrl,
          base64Payload: prepared.base64Payload,
          status: 'queued',
          provider: file.name.replace(/\.[^.]+$/, ''),
          facilitySubtitle: '',
          date: todayYmd(),
          description: '',
          billedAmount: '0',
          insurancePaid: '0',
          copay: '0',
          outOfPocket: '0',
          lineItemsText: '',
          category: 'medical_bills',
          hsaEligible: true,
        });
      } catch {
        // Skip unreadable file
      }
    }

    setDrafts((prev) => (mode === 'single' ? newDrafts : [...prev, ...newDrafts]));

    // Process queue with concurrency of 2 for speed without overwhelming the API
    const queue = [...newDrafts];
    const workerCount = Math.min(2, queue.length);
    const workers = Array.from({ length: workerCount }, async () => {
      while (queue.length > 0) {
        const next = queue.shift();
        if (next) {
          await processDraftItem(next);
        }
      }
    });

    await Promise.all(workers);
    setIsExtractingQueue(false);
  };

  const updateDraftField = <K extends keyof ReviewDraft>(id: string, field: K, value: ReviewDraft[K]) => {
    setDrafts((prev) => prev.map((d) => (d.id === id ? { ...d, [field]: value } : d)));
  };

  const removeDraft = (id: string) => {
    setDrafts((prev) => prev.filter((d) => d.id !== id));
  };

  const saveDraftsToLedger = () => {
    const saveable = drafts.filter((d) => d.status === 'ready' || (d.status === 'error' && d.provider.trim()));
    if (saveable.length === 0) return;

    const created: ExpenseItem[] = saveable.map((d, idx) => {
      const billedNum = Math.max(0, Number(d.billedAmount) || 0);
      const insNum = Math.max(0, Number(d.insurancePaid) || 0);
      const copayNum = Math.max(0, Number(d.copay) || 0);
      const oopNum = d.outOfPocket !== '' ? Math.max(0, Number(d.outOfPocket) || 0) : Math.max(0, billedNum - insNum);
      const lineItems = d.lineItemsText
        .split(/\r?\n/)
        .map((x) => x.trim())
        .filter(Boolean);

      return {
        id: `exp-${Date.now()}-${idx}`,
        date: /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : todayYmd(),
        provider: d.provider.trim() || 'Medical Provider',
        facilitySubtitle: d.facilitySubtitle.trim() || undefined,
        description: d.description.trim() || getCategoryLabel(d.category, lang),
        category: d.category,
        billedAmount: billedNum,
        insurancePaid: insNum,
        copay: copayNum,
        outOfPocket: oopNum,
        hsaEligible: d.hsaEligible,
        lineItems: lineItems.length ? lineItems : undefined,
        receiptDataUrl: d.receiptDataUrl,
        receiptMimeType: d.mimeType,
        receiptFileName: d.fileName,
        addedBy: activePartner,
      };
    });

    updateData((prev) => ({
      ...prev,
      expenses: [...created, ...prev.expenses],
    }));

    setDrafts([]);
    setBatchModalOpen(false);
    showToast(
      lang === 'fr'
        ? `${created.length} reçu(s) enregistré(s) dans le registre`
        : `${created.length} receipt(s) saved to ledger`,
      'success',
    );
  };

  // One-click category re-tagging directly on a ledger row
  const handleQuickRetag = (expenseId: string, nextCategory: ExpenseCategory) => {
    updateData((d) => ({
      ...d,
      expenses: d.expenses.map((item) =>
        item.id === expenseId ? { ...item, category: nextCategory } : item,
      ),
    }));
    setRetagOpenId(null);
    showToast(
      lang === 'fr'
        ? `Catégorie mise à jour : ${getCategoryLabel(nextCategory, 'fr')}`
        : `Re-tagged as ${getCategoryLabel(nextCategory, 'en')}`,
      'success',
    );
  };

  // -------------------------------------------------------------------------
  // Dynamic CSV (HSA/FSA) & PDF (Printable Summary) Export
  // -------------------------------------------------------------------------
  const handleExportCsv = () => {
    const header = [
      'Date',
      'Provider',
      'Facility',
      'Category',
      'Description',
      'Line-Item Details',
      'Total Billed ($)',
      'Insurance Paid ($)',
      'Copay ($)',
      'Out-of-Pocket ($)',
      'HSA/FSA Eligible',
    ];
    const esc = (v: string) => `"${v.replace(/"/g, '""')}"`;
    const rows = data.expenses.map((e) => [
      e.date,
      esc(e.provider),
      esc(e.facilitySubtitle ?? ''),
      esc(getCategoryLabel(e.category, lang)),
      esc(e.description),
      esc((e.lineItems ?? []).join(' ; ')),
      e.billedAmount.toFixed(2),
      e.insurancePaid.toFixed(2),
      e.copay.toFixed(2),
      e.outOfPocket.toFixed(2),
      e.hsaEligible ? 'Yes' : 'No',
    ]);
    // Dynamic Summary Totals Row
    rows.push([
      'TOTAL',
      esc(`${data.expenses.length} receipts`),
      '',
      '',
      esc('Summary Totals'),
      esc(`HSA/FSA Eligible OOP: ${totals.hsaTotal.toFixed(2)}`),
      totals.billed.toFixed(2),
      totals.insurance.toFixed(2),
      totals.copay.toFixed(2),
      totals.oop.toFixed(2),
      '',
    ]);

    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `maman-bebe-hsa-fsa-expenses-${todayYmd()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(lang === 'fr' ? 'Export CSV HSA/FSA téléchargé' : 'HSA/FSA CSV export downloaded', 'success');
  };

  const handleExportPdf = () => {
    exportExpensesPdf({ profile: data.profile, expenses: data.expenses, lang });
    showToast(lang === 'fr' ? 'Résumé imprimable PDF généré' : 'Printable PDF summary generated', 'success');
  };

  const readyDraftCount = drafts.filter((d) => d.status === 'ready').length;
  const processingDraftCount = drafts.filter((d) => d.status === 'processing' || d.status === 'queued').length;

  return (
    <div className="space-y-5">
      {/* Hidden native inputs for Single Receipt Scan & Batch Import */}
      <input
        ref={singleFileInputRef}
        type="file"
        accept="image/*,application/pdf"
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            enqueueFiles(e.target.files, 'single');
          }
          e.target.value = '';
        }}
      />
      <input
        ref={batchFileInputRef}
        type="file"
        accept="image/*,application/pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            enqueueFiles(e.target.files, 'batch');
          }
          e.target.value = '';
        }}
      />

      {/* 1. Top Page Heading + Quick Manual Add Button */}
      <section className="flex items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-card border border-border shadow-soft flex items-center justify-center text-primary shrink-0">
            <ReceiptText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-foreground leading-tight">
              {lang === 'fr' ? 'Dépenses Médicales & Bébé' : 'Medical & Baby Expenses'}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
              {lang === 'fr'
                ? `${data.expenses.length} reçus et factures suivis`
                : `${data.expenses.length} receipts & invoices tracked`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openManualAdd}
          aria-label={lang === 'fr' ? 'Ajouter une dépense' : 'Add an expense'}
          className="w-11 h-11 rounded-full bg-primary text-primary-foreground shadow-soft flex items-center justify-center hover:opacity-95 active:scale-95 transition-all cursor-pointer shrink-0"
        >
          <Plus className="w-5 h-5" />
        </button>
      </section>

      {/* 2. Top Summary Cards + Medical Summary HSA/FSA + Dynamic Export & Annual Deductible */}
      <section className="card-soft p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold text-foreground">
            {lang === 'fr' ? 'Résumé médical · HSA / FSA' : 'Medical summary · HSA / FSA'}
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="min-h-[40px] px-3.5 rounded-full bg-surface border border-border hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-primary" />
              CSV HSA/FSA
            </button>
            <button
              type="button"
              onClick={handleExportPdf}
              className="min-h-[40px] px-3.5 rounded-full bg-surface border border-border hover:bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-primary" />
              {lang === 'fr' ? 'Résumé imprimable' : 'Printable summary'}
            </button>
          </div>
        </div>

        {/* 4 Summary Metrics */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {[
            { labelFr: 'Total facturé', labelEn: 'Total Billed', val: totals.billed, tone: 'text-foreground' },
            { labelFr: 'Assurance payée', labelEn: 'Insurance Paid', val: totals.insurance, tone: 'text-success' },
            { labelFr: 'Copays', labelEn: 'Copays', val: totals.copay, tone: 'text-primary' },
            { labelFr: 'Reste à charge', labelEn: 'Out-of-Pocket', val: totals.oop, tone: 'text-foreground' },
          ].map((kpi) => (
            <div key={kpi.labelEn} className="rounded-2xl bg-surface border border-border/80 px-4 py-3">
              <div className="text-[11px] font-medium text-muted-foreground">
                {lang === 'fr' ? kpi.labelFr : kpi.labelEn}
              </div>
              <div className={`font-display text-xl sm:text-2xl font-semibold tabular-nums mt-0.5 ${kpi.tone}`}>
                {formatCurrency(kpi.val, lang)}
              </div>
            </div>
          ))}
        </div>

        {/* Editable Annual Deductible & HSA/FSA Goal Progress */}
        <div className="pt-2 border-t border-border/70 grid grid-cols-1 sm:grid-cols-12 gap-4 items-end">
          <div className="sm:col-span-4">
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr' ? 'Franchise annuelle / Objectif HSA ($)' : 'Annual deductible / HSA goal ($)'}
            </label>
            <input
              type="number"
              min="100"
              step="50"
              value={data.profile.hsaGoal}
              onChange={(e) => {
                const nextGoal = Math.max(0, Number(e.target.value) || 0);
                updateData((d) => ({
                  ...d,
                  profile: { ...d.profile, hsaGoal: nextGoal },
                }));
              }}
              className="w-full min-h-[42px] px-3.5 rounded-full bg-surface border border-input text-sm font-semibold tabular-nums focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="sm:col-span-8 space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-foreground">
                {lang === 'fr' ? 'Progression Objectif HSA / FSA' : 'HSA / FSA Deductible Goal'}
              </span>
              <span className="font-semibold text-primary tabular-nums">
                {formatCurrency(totals.hsaTotal, lang)} / {formatCurrency(hsaGoal, lang)} ({hsaPercent} %)
              </span>
            </div>
            <progress value={hsaPercent} max={100} className="w-full h-2.5" />
          </div>
        </div>
      </section>

      {/* 3. Highlighted Warm Bronze Action Card (Matching Screenshot 1) */}
      <section className="hero-gradient rounded-3xl p-5 sm:p-6 shadow-lift space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold opacity-90">
              {lang === 'fr' ? 'Total Dépenses Santé & Bébé (Reste à charge)' : 'Total Baby & Healthcare Expenses'}
            </p>
            <div className="font-display text-4xl sm:text-5xl font-semibold tabular-nums mt-1">
              {formatCurrency(totals.oop, lang)}
            </div>
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs opacity-90">
            <Sparkles className="w-4 h-4" />
            <span>
              {lang === 'fr' ? 'Extraction IA Gemini Vision (Image & PDF)' : 'Gemini Vision AI Receipt & EOB Scanner'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={openManualAdd}
            className="min-h-[46px] px-5 rounded-full bg-card/95 hover:bg-card text-foreground text-sm font-semibold shadow-soft inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-primary" />
            {lang === 'fr' ? 'Ajouter une dépense' : 'Add an expense'}
          </button>

          <button
            type="button"
            onClick={() => singleFileInputRef.current?.click()}
            className="min-h-[46px] px-5 rounded-full bg-card/95 hover:bg-card text-foreground text-sm font-semibold shadow-soft inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
          >
            <Camera className="w-4 h-4 text-primary" />
            {lang === 'fr' ? 'Scanner un reçu' : 'Scan a receipt'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => {
            setBatchMode('batch');
            setBatchModalOpen(true);
          }}
          className="w-full min-h-[46px] px-5 rounded-full bg-card/95 hover:bg-card text-foreground text-sm font-semibold shadow-soft inline-flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
        >
          <Files className="w-4 h-4 text-primary" />
          {lang === 'fr'
            ? 'Import groupé de plusieurs factures (Images & PDF)'
            : 'Batch import multiple bills'}
        </button>
      </section>

      {/* 4. One-Click Category Filter Pills Row (with Live Item Counts) */}
      <section aria-label={lang === 'fr' ? 'Filtres par catégorie' : 'Category filters'} className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveCategory('all')}
            className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
              activeCategory === 'all'
                ? 'bg-primary text-primary-foreground shadow-soft'
                : 'bg-card border border-border text-foreground hover:bg-muted'
            }`}
          >
            {lang === 'fr' ? `Tout (${categoryCounts.all})` : `All (${categoryCounts.all})`}
          </button>

          {EXPENSE_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.id;
            const count = categoryCounts[cat.id] ?? 0;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setActiveCategory(cat.id)}
                className={`min-h-[40px] px-4 rounded-full text-xs font-semibold transition-all cursor-pointer whitespace-nowrap tabular-nums ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-soft'
                    : 'bg-card border border-border text-foreground hover:bg-muted'
                }`}
              >
                {lang === 'fr' ? cat.labelFr : cat.labelEn}
                {count > 0 ? ` (${count})` : ''}
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Horizontal "Expense breakdown" Chart (Matching Screenshot 2) */}
      {breakdownData.length > 0 && (
        <section className="card-soft p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {lang === 'fr' ? 'Répartition des dépenses (Reste à charge)' : 'Expense breakdown'}
            </h2>
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatCurrency(totals.oop, lang)}
            </span>
          </div>

          <div style={{ height: Math.max(150, breakdownData.length * 46 + 24) }} className="w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={breakdownData}
                layout="vertical"
                margin={{ top: 4, right: 20, left: 10, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="var(--color-border)" />
                <XAxis
                  type="number"
                  tickFormatter={(v) => `$${v}`}
                  tick={{ fontSize: 11, fill: 'var(--color-muted-foreground)' }}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={150}
                  tick={{ fontSize: 11, fill: 'var(--color-foreground)' }}
                />
                <Tooltip
                  formatter={(value: unknown) => [
                    formatCurrency(Number(value) || 0, lang),
                    lang === 'fr' ? 'Reste à charge' : 'Out-of-Pocket',
                  ]}
                  contentStyle={{
                    backgroundColor: 'var(--color-card)',
                    borderColor: 'var(--color-border)',
                    borderRadius: '14px',
                    fontSize: '12px',
                  }}
                />
                <Bar
                  dataKey="oop"
                  fill="var(--color-chart-1)"
                  radius={[0, 8, 8, 0]}
                  barSize={24}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      )}

      {/* 6. Claims & Receipts Ledger Cards (Matching Screenshot 2) */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-foreground">
            {lang === 'fr' ? 'Registre des factures & reçus' : 'Claims & Receipts Ledger'}
          </h2>
          <span className="text-xs text-muted-foreground tabular-nums">
            {filteredExpenses.length}{' '}
            {lang === 'fr' ? 'affiché(s)' : 'shown'}
          </span>
        </div>

        {filteredExpenses.length === 0 ? (
          <div className="card-soft p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-foreground">
              {lang === 'fr'
                ? 'Aucune facture dans cette catégorie.'
                : 'No bills or receipts in this category yet.'}
            </p>
            <p className="text-xs text-muted-foreground">
              {lang === 'fr'
                ? 'Scannez un reçu ou importez plusieurs factures en un clic.'
                : 'Scan a receipt or batch import multiple bills with Gemini Vision.'}
            </p>
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredExpenses.map((exp) => {
              const isExpanded = Boolean(expandedItems[exp.id]);
              const isRetagging = retagOpenId === exp.id;
              const lineItems = exp.lineItems ?? [];

              return (
                <article key={exp.id} className="card-soft p-5 space-y-3.5">
                  {/* Top Row: Provider/Description + Out-of-Pocket Headline */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <h3 className="font-display text-lg font-semibold text-foreground leading-snug">
                        {exp.provider}
                        {exp.description && exp.description !== exp.provider ? (
                          <span className="font-normal"> — {exp.description}</span>
                        ) : null}
                      </h3>
                      {exp.facilitySubtitle && (
                        <p className="text-xs font-medium text-muted-foreground">
                          {exp.facilitySubtitle}
                        </p>
                      )}
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground pt-0.5">
                        <button
                          type="button"
                          onClick={() => setRetagOpenId(isRetagging ? null : exp.id)}
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-muted hover:bg-accent text-foreground font-semibold transition-colors cursor-pointer"
                          title={lang === 'fr' ? 'Cliquer pour changer de catégorie' : 'Click to re-tag category'}
                        >
                          <Tag className="w-3 h-3 text-primary" />
                          {getCategoryLabel(exp.category, lang)}
                        </button>
                        <span>· {formatDateLocalized(exp.date, lang)}</span>
                        {exp.hsaEligible && <span>· HSA/FSA</span>}
                        <span>· {exp.addedBy === 'fatou' ? 'Fatou' : 'Bala'}</span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <div className="font-display text-xl font-semibold text-primary tabular-nums">
                        {formatCurrency(exp.outOfPocket, lang)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {lang === 'fr' ? 'Reste à charge' : 'Out-of-pocket'}
                      </div>
                    </div>
                  </div>

                  {/* One-Click Inline Category Re-Tagging Bar */}
                  {isRetagging && (
                    <div className="rounded-2xl bg-muted/60 p-3 space-y-2 animate-[rise_0.16s_ease-out]">
                      <div className="flex items-center justify-between text-[11px] font-semibold text-muted-foreground">
                        <span>
                          {lang === 'fr' ? 'Changer la catégorie en un clic :' : 'One-click category re-tag:'}
                        </span>
                        <button
                          type="button"
                          onClick={() => setRetagOpenId(null)}
                          className="text-foreground hover:text-primary"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {EXPENSE_CATEGORIES.map((cat) => (
                          <button
                            key={cat.id}
                            type="button"
                            onClick={() => handleQuickRetag(exp.id, cat.id)}
                            className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                              exp.category === cat.id
                                ? 'bg-primary text-primary-foreground'
                                : 'bg-card border border-border text-foreground hover:bg-accent'
                            }`}
                          >
                            {lang === 'fr' ? cat.labelFr : cat.labelEn}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Financial Split Grid (Billed / Insurance Paid / Copay / Out-of-Pocket) */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    <div>
                      <div className="text-[11px] text-muted-foreground">
                        {lang === 'fr' ? 'Facturé ($)' : 'Total billed ($)'}
                      </div>
                      <div className="text-sm font-semibold text-foreground tabular-nums">
                        {formatCurrency(exp.billedAmount, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">
                        {lang === 'fr' ? 'Assurance payée ($)' : 'Insurance paid ($)'}
                      </div>
                      <div className="text-sm font-semibold text-success tabular-nums">
                        {formatCurrency(exp.insurancePaid, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">
                        {lang === 'fr' ? 'Copay ($)' : 'Copayment ($)'}
                      </div>
                      <div className="text-sm font-semibold text-foreground tabular-nums">
                        {formatCurrency(exp.copay, lang)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-muted-foreground">
                        {lang === 'fr' ? 'Payé de poche ($)' : 'Out-of-pocket paid ($)'}
                      </div>
                      <div className="text-sm font-semibold text-foreground tabular-nums">
                        {formatCurrency(exp.outOfPocket, lang)}
                      </div>
                    </div>
                  </div>

                  {/* Collapsible Extracted Line Items */}
                  {lineItems.length > 0 && (
                    <div className="pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedItems((prev) => ({ ...prev, [exp.id]: !prev[exp.id] }))
                        }
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronDown className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronRight className="w-3.5 h-3.5" />
                        )}
                        {lang === 'fr'
                          ? `Détails extraits (${lineItems.length})`
                          : `Extracted line items (${lineItems.length})`}
                      </button>

                      {isExpanded && (
                        <ul className="mt-2 rounded-2xl bg-surface border border-border/80 px-4 py-3 space-y-1.5 text-xs text-foreground/90">
                          {lineItems.map((line, i) => (
                            <li key={i} className="leading-relaxed">
                              • {line}
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}

                  {/* Bottom Action Row: View Receipt Thumbnail/Button, Edit, Delete */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <div className="flex items-center gap-2">
                      {exp.receiptDataUrl ? (
                        <button
                          type="button"
                          onClick={() =>
                            setViewingReceipt({
                              title: exp.provider,
                              subtitle: `${formatDateLocalized(exp.date, lang)} · ${exp.description}`,
                              dataUrl: exp.receiptDataUrl!,
                              mimeType: exp.receiptMimeType,
                              fileName: exp.receiptFileName,
                            })
                          }
                          className="min-h-[38px] px-3.5 rounded-full bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-2 transition-colors cursor-pointer"
                        >
                          {exp.receiptMimeType === 'application/pdf' ? (
                            <FileText className="w-3.5 h-3.5 text-primary" />
                          ) : (
                            <img
                              src={exp.receiptDataUrl}
                              alt=""
                              className="w-5 h-5 rounded object-cover border border-border"
                            />
                          )}
                          <span>{lang === 'fr' ? 'Voir le reçu' : 'View receipt'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openManualEdit(exp)}
                          className="min-h-[38px] px-3.5 rounded-full bg-surface border border-border hover:bg-muted text-xs font-medium text-muted-foreground inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <ImagePlus className="w-3.5 h-3.5 text-primary" />
                          {lang === 'fr' ? 'Joindre un reçu' : 'Attach receipt'}
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openManualEdit(exp)}
                        aria-label={t(lang, 'edit')}
                        className="min-h-[38px] min-w-[38px] rounded-xl text-muted-foreground hover:text-foreground hover:bg-muted flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          updateData((d) => ({
                            ...d,
                            expenses: d.expenses.filter((item) => item.id !== exp.id),
                          }));
                          showToast(lang === 'fr' ? 'Dépense supprimée' : 'Expense deleted');
                        }}
                        aria-label={t(lang, 'delete')}
                        className="min-h-[38px] min-w-[38px] rounded-xl text-muted-foreground hover:text-alert hover:bg-alert-container flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* ===================================================================== */}
      {/* MODAL 1: Manual Add / Edit Expense                                    */}
      {/* ===================================================================== */}
      <ModalSheet
        open={manualOpen}
        onClose={() => setManualOpen(false)}
        title={
          editingExpense
            ? lang === 'fr'
              ? 'Modifier la dépense'
              : 'Edit Expense'
            : lang === 'fr'
              ? 'Ajouter une dépense'
              : 'Add an Expense'
        }
        subtitle={
          lang === 'fr'
            ? 'Saisie manuelle ou mise à jour des montants et détails'
            : 'Manual entry or update of financial split and itemized details'
        }
      >
        <form onSubmit={handleSaveManual} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Prestataire / Pharmacie / Magasin *' : 'Provider / Pharmacy / Store *'}
              </label>
              <input
                required
                value={mProvider}
                onChange={(e) => setMProvider(e.target.value)}
                placeholder="Progyny, Alto Pharmacy, RMA NY…"
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Date de service / d’achat' : 'Date of service / purchase'}
              </label>
              <input
                type="date"
                value={mDate}
                onChange={(e) => setMDate(e.target.value)}
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Sous-titre clinique / établissement' : 'Facility / Sub-provider'}
              </label>
              <input
                value={mFacility}
                onChange={(e) => setMFacility(e.target.value)}
                placeholder="Progyny (ALTO), Elmhurst…"
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Description / Résumé' : 'Summary / Title'}
              </label>
              <input
                value={mDescription}
                onChange={(e) => setMDescription(e.target.value)}
                placeholder="J0725 · PIO + Estrace…"
                className="w-full min-h-[42px] px-3 rounded-xl bg-surface border border-input text-sm"
              />
            </div>
          </div>

          {/* One-click Category Pills inside Modal */}
          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1.5">
              {lang === 'fr' ? 'Catégorie' : 'Category'}
            </label>
            <div className="flex flex-wrap gap-1.5">
              {EXPENSE_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setMCategory(cat.id)}
                  className={`min-h-[34px] px-3 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    mCategory === cat.id
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-foreground hover:bg-accent'
                  }`}
                >
                  {lang === 'fr' ? cat.labelFr : cat.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* 4 Financial Split Inputs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Facturé ($)' : 'Billed ($)'}
              </label>
              <input
                type="number"
                step="0.01"
                value={mBilled}
                onChange={(e) => setMBilled(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Assurance ($)' : 'Insurance ($)'}
              </label>
              <input
                type="number"
                step="0.01"
                value={mInsurance}
                onChange={(e) => setMInsurance(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'Copay ($)' : 'Copay ($)'}
              </label>
              <input
                type="number"
                step="0.01"
                value={mCopay}
                onChange={(e) => setMCopay(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                {lang === 'fr' ? 'De poche ($)' : 'Out-of-Pocket ($)'}
              </label>
              <input
                type="number"
                step="0.01"
                value={mOop}
                onChange={(e) => setMOop(e.target.value)}
                className="w-full min-h-[42px] px-2.5 rounded-xl bg-surface border border-input text-sm tabular-nums"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-foreground mb-1">
              {lang === 'fr'
                ? 'Détails / Lignes du reçu (une ligne par article)'
                : 'Itemized Details / Line Items (one per line)'}
            </label>
            <textarea
              rows={3}
              value={mLineItems}
              onChange={(e) => setMLineItems(e.target.value)}
              placeholder={
                lang === 'fr'
                  ? 'Ex.\nJ0725 · Novarel 5,000IU\nEstrace 2 mg (90 comprimés)'
                  : 'e.g.\nJ0725 · Novarel 5,000IU\nEstrace 2 mg (90 tablets)'
              }
              className="w-full p-2.5 rounded-xl bg-surface border border-input text-xs"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer">
              <input
                type="checkbox"
                checked={mHsa}
                onChange={(e) => setMHsa(e.target.checked)}
                className="w-4 h-4 accent-primary"
              />
              {lang === 'fr' ? 'Éligible HSA / FSA' : 'HSA / FSA Eligible'}
            </label>

            <label className="min-h-[38px] px-3.5 rounded-xl bg-muted hover:bg-accent text-xs font-semibold text-foreground inline-flex items-center gap-1.5 cursor-pointer">
              <ImagePlus className="w-4 h-4 text-primary" />
              {mReceiptDataUrl
                ? lang === 'fr'
                  ? 'Reçu joint ✓ (Changer)'
                  : 'Receipt attached ✓ (Replace)'
                : lang === 'fr'
                  ? 'Joindre image / PDF'
                  : 'Attach Image / PDF'}
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={handleManualReceiptAttach}
                className="hidden"
              />
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setManualOpen(false)}
              className="min-h-[44px] px-4 rounded-xl bg-muted text-sm font-semibold cursor-pointer"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      </ModalSheet>

      {/* ===================================================================== */}
      {/* MODAL 2: Gemini Vision Single Scan & Batch Import Review Queue        */}
      {/* ===================================================================== */}
      {batchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/55 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="AI Receipt Extraction & Batch Review"
          onClick={() => !isExtractingQueue && setBatchModalOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-3xl bg-card border border-border shadow-lift overflow-hidden animate-[rise_0.22s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-3 px-5 pt-4 pb-3 border-b border-border/80">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary shrink-0" />
                  <h3 className="font-display text-xl font-semibold text-foreground leading-tight">
                    {batchMode === 'single'
                      ? lang === 'fr'
                        ? 'Analyse IA du reçu · Vérification'
                        : 'AI Receipt Scan · Review & Save'
                      : lang === 'fr'
                        ? 'Import groupé de factures · File Gemini Vision'
                        : 'Batch Import Bills · Gemini Vision Queue'}
                  </h3>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {lang === 'fr'
                    ? 'Vérifiez ou modifiez chaque champ extrait et la catégorie avant d’enregistrer dans le registre.'
                    : 'Review or edit every extracted amount, line item, and category before saving to your ledger.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setBatchModalOpen(false)}
                aria-label="Close"
                className="min-h-[44px] min-w-[44px] -mr-2 -mt-1 flex items-center justify-center rounded-full text-muted-foreground hover:bg-muted cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="overflow-y-auto px-5 py-4 flex-1 space-y-4">
              {/* Drag-and-Drop Multi-File Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  if (e.dataTransfer.files?.length) {
                    enqueueFiles(e.dataTransfer.files, 'batch');
                  }
                }}
                onClick={() => batchFileInputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-5 text-center transition-colors cursor-pointer ${
                  isDragging
                    ? 'border-primary bg-primary/10'
                    : 'border-border hover:border-primary/60 bg-surface'
                }`}
              >
                <Upload className="w-6 h-6 text-primary mx-auto mb-2" />
                <div className="text-sm font-semibold text-foreground">
                  {lang === 'fr'
                    ? 'Glissez-déposez vos factures / reçus ici ou cliquez pour parcourir'
                    : 'Drag & drop multiple bills / receipts here, or click to select files'}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {lang === 'fr'
                    ? 'JPG, PNG, WebP, HEIC ou PDF · 10+ factures ou EOB simultanément'
                    : 'Supports JPG, PNG, WebP, HEIC & PDF · Upload 10+ medical bills, EOBs, or receipts at once'}
                </p>
              </div>

              {/* Queue Status Summary */}
              {drafts.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-foreground tabular-nums">
                    {lang === 'fr'
                      ? `${readyDraftCount}/${drafts.length} prêt(s)`
                      : `${readyDraftCount}/${drafts.length} ready`}
                    {processingDraftCount > 0
                      ? lang === 'fr'
                        ? ` · ${processingDraftCount} en cours d’analyse…`
                        : ` · ${processingDraftCount} extracting…`
                      : ''}
                  </span>
                  <button
                    type="button"
                    onClick={() => setDrafts([])}
                    className="text-muted-foreground hover:text-alert font-semibold cursor-pointer"
                  >
                    {lang === 'fr' ? 'Vider la file' : 'Clear queue'}
                  </button>
                </div>
              )}

              {/* Editable Multi-Row Review List */}
              <div className="space-y-3.5">
                {drafts.map((draft, idx) => (
                  <div
                    key={draft.id}
                    className="rounded-2xl bg-surface border border-border p-4 space-y-3"
                  >
                    {/* Draft Header: Thumbnail + Filename + Status + Remove */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() =>
                            setViewingReceipt({
                              title: draft.provider || draft.fileName,
                              subtitle: draft.fileName,
                              dataUrl: draft.receiptDataUrl,
                              mimeType: draft.mimeType,
                              fileName: draft.fileName,
                            })
                          }
                          className="w-12 h-12 rounded-xl border border-border bg-card overflow-hidden flex items-center justify-center shrink-0 cursor-pointer hover:ring-2 hover:ring-primary/40"
                          title={lang === 'fr' ? 'Aperçu du document' : 'Preview attachment'}
                        >
                          {draft.mimeType === 'application/pdf' ? (
                            <FileText className="w-5 h-5 text-primary" />
                          ) : (
                            <img
                              src={draft.receiptDataUrl}
                              alt={draft.fileName}
                              className="w-full h-full object-cover"
                            />
                          )}
                        </button>

                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-foreground truncate">
                            #{idx + 1} · {draft.fileName}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px]">
                            {draft.status === 'processing' && (
                              <span className="text-primary font-semibold inline-flex items-center gap-1">
                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                {lang === 'fr' ? 'Extraction Gemini Vision…' : 'Extracting with Gemini Vision…'}
                              </span>
                            )}
                            {draft.status === 'queued' && (
                              <span className="text-muted-foreground">
                                {lang === 'fr' ? 'En attente dans la file…' : 'Queued…'}
                              </span>
                            )}
                            {draft.status === 'ready' && (
                              <span className="text-success font-semibold inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                {lang === 'fr' ? 'Champs extraits · Prêt à enregistrer' : 'Extracted · Ready to review'}
                              </span>
                            )}
                            {draft.status === 'error' && (
                              <span className="text-alert font-semibold inline-flex items-center gap-1">
                                <AlertCircle className="w-3.5 h-3.5" />
                                {draft.errorMessage}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {draft.status === 'error' && (
                          <button
                            type="button"
                            onClick={() => processDraftItem(draft)}
                            className="min-h-[34px] px-2.5 rounded-xl bg-muted text-xs font-semibold text-foreground inline-flex items-center gap-1 cursor-pointer"
                          >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {lang === 'fr' ? 'Réessayer' : 'Retry'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setViewingReceipt({
                              title: draft.provider || draft.fileName,
                              subtitle: draft.fileName,
                              dataUrl: draft.receiptDataUrl,
                              mimeType: draft.mimeType,
                              fileName: draft.fileName,
                            })
                          }
                          aria-label="Preview"
                          className="min-h-[34px] min-w-[34px] rounded-xl text-muted-foreground hover:bg-muted flex items-center justify-center cursor-pointer"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeDraft(draft.id)}
                          aria-label={t(lang, 'delete')}
                          className="min-h-[34px] min-w-[34px] rounded-xl text-muted-foreground hover:text-alert hover:bg-alert-container flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Editable Fields Table / Grid (Shown once Ready or Error for manual fallback edit) */}
                    {(draft.status === 'ready' || draft.status === 'error') && (
                      <div className="space-y-3 pt-2 border-t border-border/70">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Prestataire / Magasin' : 'Provider / Store'}
                            </label>
                            <input
                              value={draft.provider}
                              onChange={(e) => updateDraftField(draft.id, 'provider', e.target.value)}
                              className="w-full min-h-[38px] px-3 rounded-xl bg-card border border-input text-xs font-semibold"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Date de service' : 'Service Date'}
                            </label>
                            <input
                              type="date"
                              value={draft.date}
                              onChange={(e) => updateDraftField(draft.id, 'date', e.target.value)}
                              className="w-full min-h-[38px] px-3 rounded-xl bg-card border border-input text-xs tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Description' : 'Description'}
                            </label>
                            <input
                              value={draft.description}
                              onChange={(e) => updateDraftField(draft.id, 'description', e.target.value)}
                              className="w-full min-h-[38px] px-3 rounded-xl bg-card border border-input text-xs"
                            />
                          </div>
                        </div>

                        {/* Financial Split Row */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Total Facturé ($)' : 'Total Billed ($)'}
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={draft.billedAmount}
                              onChange={(e) => updateDraftField(draft.id, 'billedAmount', e.target.value)}
                              className="w-full min-h-[38px] px-2.5 rounded-xl bg-card border border-input text-xs font-semibold tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Assurance Payée ($)' : 'Insurance Paid ($)'}
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={draft.insurancePaid}
                              onChange={(e) => updateDraftField(draft.id, 'insurancePaid', e.target.value)}
                              className="w-full min-h-[38px] px-2.5 rounded-xl bg-card border border-input text-xs font-semibold tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Copay ($)' : 'Copayment ($)'}
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={draft.copay}
                              onChange={(e) => updateDraftField(draft.id, 'copay', e.target.value)}
                              className="w-full min-h-[38px] px-2.5 rounded-xl bg-card border border-input text-xs font-semibold tabular-nums"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Reste à Charge ($)' : 'Out-of-Pocket ($)'}
                            </label>
                            <input
                              type="number"
                              step="0.01"
                              value={draft.outOfPocket}
                              onChange={(e) => updateDraftField(draft.id, 'outOfPocket', e.target.value)}
                              className="w-full min-h-[38px] px-2.5 rounded-xl bg-card border border-input text-xs font-semibold tabular-nums"
                            />
                          </div>
                        </div>

                        {/* One-Click Category Pills inside Review Table */}
                        <div className="space-y-1">
                          <span className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                            {lang === 'fr' ? 'Catégorie suggérée (clic rapide) :' : 'Auto-suggested category (one-click edit):'}
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {EXPENSE_CATEGORIES.map((cat) => (
                              <button
                                key={cat.id}
                                type="button"
                                onClick={() => updateDraftField(draft.id, 'category', cat.id)}
                                className={`min-h-[30px] px-2.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                                  draft.category === cat.id
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-card border border-border text-foreground hover:bg-muted'
                                }`}
                              >
                                {lang === 'fr' ? cat.labelFr : cat.labelEn}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* Itemized Line Items + HSA Checkbox */}
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                          <div className="sm:col-span-9">
                            <label className="block text-[10px] font-semibold uppercase tracking-wide text-muted-foreground mb-1">
                              {lang === 'fr' ? 'Détails / Articles extraits' : 'Itemized Details / Line Items'}
                            </label>
                            <textarea
                              rows={2}
                              value={draft.lineItemsText}
                              onChange={(e) => updateDraftField(draft.id, 'lineItemsText', e.target.value)}
                              className="w-full p-2 rounded-xl bg-card border border-input text-xs"
                            />
                          </div>
                          <div className="sm:col-span-3 pt-4">
                            <label className="inline-flex items-center gap-2 text-xs font-semibold text-foreground cursor-pointer">
                              <input
                                type="checkbox"
                                checked={draft.hsaEligible}
                                onChange={(e) => updateDraftField(draft.id, 'hsaEligible', e.target.checked)}
                                className="w-4 h-4 accent-primary"
                              />
                              HSA / FSA
                            </label>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Footer */}
            <div className="px-5 py-3.5 border-t border-border/80 bg-card flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {lang === 'fr'
                  ? 'Les images et PDF originaux seront attachés dans le registre.'
                  : 'Original bill images & PDFs are saved for viewing in your ledger.'}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setBatchModalOpen(false)}
                  className="min-h-[42px] px-4 rounded-xl bg-muted text-xs font-semibold text-foreground cursor-pointer"
                >
                  {t(lang, 'cancel')}
                </button>
                <button
                  type="button"
                  disabled={drafts.length === 0 || processingDraftCount > 0}
                  onClick={saveDraftsToLedger}
                  className="min-h-[42px] px-5 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer shadow-soft"
                >
                  <Check className="w-4 h-4" />
                  {lang === 'fr'
                    ? `Enregistrer dans le registre (${drafts.length})`
                    : `Save to Ledger (${drafts.length})`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: Full Attached Receipt / PDF Viewer                           */}
      {/* ===================================================================== */}
      <ModalSheet
        open={Boolean(viewingReceipt)}
        onClose={() => setViewingReceipt(null)}
        title={viewingReceipt?.title ?? ''}
        subtitle={viewingReceipt?.subtitle}
      >
        {viewingReceipt && (
          <div className="space-y-3">
            {viewingReceipt.mimeType === 'application/pdf' ? (
              <div className="space-y-3">
                <iframe
                  src={viewingReceipt.dataUrl}
                  title={viewingReceipt.title}
                  className="w-full h-[55vh] rounded-2xl border border-border bg-white"
                />
                <div className="flex justify-end">
                  <a
                    href={viewingReceipt.dataUrl}
                    download={viewingReceipt.fileName || 'receipt.pdf'}
                    className="min-h-[40px] px-4 rounded-xl bg-primary text-primary-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    {lang === 'fr' ? 'Télécharger le PDF' : 'Download PDF'}
                  </a>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-2xl overflow-hidden border border-border bg-surface">
                  <img
                    src={viewingReceipt.dataUrl}
                    alt={viewingReceipt.title}
                    className="w-full max-h-[60vh] object-contain"
                  />
                </div>
                <div className="flex justify-end">
                  <a
                    href={viewingReceipt.dataUrl}
                    download={viewingReceipt.fileName || 'receipt.jpg'}
                    className="min-h-[40px] px-4 rounded-xl bg-muted text-foreground text-xs font-semibold inline-flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5 text-primary" />
                    {lang === 'fr' ? 'Télécharger l’image' : 'Download Image'}
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </ModalSheet>
    </div>
  );
}
