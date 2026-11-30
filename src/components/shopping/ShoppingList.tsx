import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { listKey, rowQueryOptions } from "@/lib/db";
import { fetchProductPreview } from "@/lib/product-preview.functions";
import { isUsableImage, resolveShoppingImage } from "@/lib/shopping-images";
import { Check, MoreHorizontal, Plus, ChevronDown, Pencil, Trash2, ImagePlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useLang } from "@/lib/i18n";

type Item = { id: string; url: string; title: string; image: string; tag: string; bought: boolean; price?: string };
const KEY = "mb-shopping-list-v1";
const PENDING = "mb-shopping-pending-v1";
type Op = { kind: "upsert"; item: Item } | { kind: "delete"; id: string };
const readOps = (): Op[] => { try { return JSON.parse(localStorage.getItem(PENDING) ?? "[]") as Op[]; } catch { return []; } };
const writeOps = (ops: Op[]) => localStorage.setItem(PENDING, JSON.stringify(ops));

const STORES: Record<string, string> = {
  amazon: "Amazon",
  target: "Target",
  walmart: "Walmart",
  etsy: "Etsy",
  nike: "Vêtements",
  zara: "Vêtements",
  hm: "Vêtements",
  gap: "Vêtements",
  oldnavy: "Vêtements",
  carters: "Vêtements",
  apple: "Tech",
  bestbuy: "Tech",
  buybuybaby: "Bébé",
  babylist: "Bébé",
};

const FALLBACK: Record<string, string> = {
  Amazon: "https://images.unsplash.com/photo-1523474253046-8cd2748b5fd2?w=400",
  Vêtements: "https://images.unsplash.com/photo-1522771930-78848d9293e8?w=400",
  Tech: "https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=400",
  Bébé: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400",
  Autre: "https://images.unsplash.com/photo-1515488042361-ee00e0ddd4e4?w=400",
};

function parseSharedInput(raw: string): { url: string; pastedTitle: string } {
  const match = /https?:\/\/[^\s"'<>]+/i.exec(raw);
  if (!match) {
    return { url: raw.trim(), pastedTitle: "" };
  }
  const url = match[0];
  const beforeUrl = raw.slice(0, match.index).replace(/[-–—:|•]+$/g, "").trim();
  const afterUrl = raw.slice(match.index + url.length).replace(/^[-–—:|•]+/g, "").trim();
  const pastedTitle = beforeUrl || afterUrl;
  return { url, pastedTitle };
}

function parseNumericPrice(price?: string): number {
  if (!price) return 0;
  const cleaned = price.replace(/[^0-9.,]/g, "").trim();
  if (!cleaned) return 0;
  const normalized =
    cleaned.includes(",") && !cleaned.includes(".")
      ? cleaned.replace(",", ".")
      : cleaned.replace(/,/g, "");
  const val = parseFloat(normalized);
  return Number.isFinite(val) ? val : 0;
}

export function tagFromUrl(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "").toLowerCase();
    if (host === "a.co" || host.endsWith(".a.co")) return "Amazon";
    const base = host.split(".").slice(-2, -1)[0] ?? host;
    const key = Object.keys(STORES).find(k => base.includes(k));
    return key ? STORES[key]! : "Autre";
  } catch {
    return "Autre";
  }
}

export function titleFromUrl(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.hostname.replace(/^www\./, "").toLowerCase() === "a.co") {
      return "";
    }
    const parts = parsed.pathname
      .split("/")
      .filter(Boolean)
      .filter(
        p =>
          !/^(dp|p|ip|product|products|listing|gp|item|t|d|ref=.+)$/i.test(p) &&
          !/^[A-Za-z0-9]{7,}$/.test(p) &&
          !/^\d+$/.test(p) &&
          /[a-z]/i.test(p),
      );
    const slug = parts.sort((a, b) => b.length - a.length)[0];
    if (!slug) return "";
    const words = decodeURIComponent(slug)
      .replace(/\.(html?|php)$/i, "")
      .split(/[-_+]+/)
      .filter(Boolean)
      .slice(0, 8);
    const t = words.join(" ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  } catch {
    return "";
  }
}

const sample = (): Item[] => [
  { id: "s1", url: "https://www.amazon.com/s?k=baby+monitor", title: "Babyphone vidéo", image: FALLBACK["Tech"]!, tag: "Amazon", bought: false },
  { id: "s2", url: "https://www.target.com/s?searchTerm=baby+swaddle", title: "Gigoteuses en coton", image: FALLBACK["Bébé"]!, tag: "Target", bought: false },
  { id: "s3", url: "https://www.carters.com/", title: "Bodies naissance", image: FALLBACK["Vêtements"]!, tag: "Vêtements", bought: false },
];

const empty = { id: "", url: "", title: "", image: "", price: "" };

export function ShoppingList() {
  const lang = useLang();
  const t = (fr: string, en: string) => (lang === "en" ? en : fr);
  const qc = useQueryClient();
  const preview = useServerFn(fetchProductPreview);
  const q = useQuery(rowQueryOptions("shopping_items", { orderBy: "created_at" }));
  const [ops, setOps] = useState<Op[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [failedImages, setFailedImages] = useState(new Set<string>());
  const savingRef = useRef(false);
  const previewRequests = useRef(new Map<string, ReturnType<typeof preview>>());
  const requestPreview = useCallback((url: string) => {
    const existing = previewRequests.current.get(url);
    if (existing) return existing;
    const request = preview({ data: { url } });
    previewRequests.current.set(url, request);
    void request.finally(() => previewRequests.current.delete(url)).catch(() => {});
    return request;
  }, [preview]);
  const [filter, setFilter] = useState("Tout");
  const [showBought, setShowBought] = useState(false);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(empty);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const flush = useCallback(async () => {
    let pending = readOps();
    while (pending.length && navigator.onLine) {
      const op = pending[0]!;
      const { error } =
        op.kind === "delete"
          ? await supabase.from("shopping_items").delete().eq("id", op.id)
          : await supabase.from("shopping_items").upsert({
              id: op.item.id,
              url: op.item.url,
              title: op.item.title,
              image: op.item.image,
              price: op.item.price ?? "",
              tag: op.item.tag,
              bought: op.item.bought,
            } as never);
      if (error) break;
      pending = pending.slice(1);
      writeOps(pending);
    }
    setOps(pending);
    void qc.invalidateQueries({ queryKey: listKey("shopping_items") });
  }, [qc]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const old = (JSON.parse(raw) as Item[])
          .filter(i => !/^s\d$/.test(i.id))
          .map(i => ({ ...i, id: /^[0-9a-f-]{36}$/.test(i.id) ? i.id : crypto.randomUUID() }));
        writeOps([...readOps(), ...old.map(item => ({ kind: "upsert" as const, item }))]);
        localStorage.removeItem(KEY);
      }
    } catch { /* ignore */ }
    setOps(readOps());
    void flush();
    window.addEventListener("online", flush);
    return () => window.removeEventListener("online", flush);
  }, [flush]);

  const push = useCallback((op: Op) => {
    const next = [...readOps(), op];
    writeOps(next);
    setOps(next);
    void flush();
  }, [flush]);

  const items = useMemo<Item[] | null>(() => {
    if (!q.data && !ops.length) return q.isLoading ? null : sample();
    let rows: Item[] = (q.data ?? []).map(r => ({
      id: r.id,
      url: r.url,
      title: r.title,
      image: r.image,
      price: (r as { price?: string }).price ?? "",
      tag: r.tag,
      bought: r.bought,
    }));
    for (const op of ops) {
      if (op.kind === "delete") rows = rows.filter(r => r.id !== op.id);
      else rows = rows.some(r => r.id === op.item.id) ? rows.map(r => (r.id === op.item.id ? op.item : r)) : [op.item, ...rows];
    }
    return rows.length || q.data ? rows : sample();
  }, [q.data, q.isLoading, ops]);

  const isSample = (id: string) => /^s\d$/.test(id);

  const list = items ?? [];
  const tags = ["Tout", ...new Set(list.map(i => i.tag))];
  const shown = list.filter(i => filter === "Tout" || i.tag === filter);
  const todo = shown.filter(i => !i.bought);
  const bought = shown.filter(i => i.bought);
  const todoTotal = useMemo(
    () => todo.reduce((sum, item) => sum + parseNumericPrice(item.price), 0),
    [todo],
  );

  const savedUrl = list.find(i => i.id === draft.id)?.url;

  const onUrl = (raw: string) => {
    const { url, pastedTitle } = parseSharedInput(raw);
    setDraft(d => ({
      ...d,
      url,
      title: pastedTitle || d.title,
      image: "",
      price: "",
    }));
  };

  useEffect(() => {
    let url = draft.url.trim();
    if (!open || !/\./.test(url) || (draft.id && savedUrl === url && isUsableImage(draft.image, url))) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    const targetUrl = url;
    let alive = true;
    const timer = setTimeout(() => {
      if (!navigator.onLine) return;
      setLoading(true);
      requestPreview(targetUrl)
        .then(r => {
          if (!alive) return;
          const cleanImage = isUsableImage(r.image, targetUrl) ? r.image.trim() : "";
          setDraft(d =>
            d.url.trim() !== draft.url.trim()
              ? d
              : {
                  ...d,
                  title: d.title.trim() || r.title?.trim() || titleFromUrl(targetUrl),
                  image: isUsableImage(d.image, targetUrl) ? d.image : cleanImage,
                  price: d.price.trim() || r.price?.trim() || "",
                },
          );
        })
        .catch(() => {})
        .finally(() => alive && setLoading(false));
    }, 500);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [draft.url, draft.id, open, requestPreview, savedUrl]);

  const tried = useRef(new Set<string>());
  useEffect(() => {
    if (!navigator.onLine || !q.data) return;
    for (const i of list) {
      if (i.bought || isSample(i.id) || tried.current.has(i.id) || isUsableImage(i.image, i.url)) continue;
      tried.current.add(i.id);
      requestPreview(i.url)
        .then(r => {
          if (!isUsableImage(r.image, i.url)) return;
          push({
            kind: "upsert",
            item: {
              ...i,
              image: r.image.trim(),
              title: i.title.trim() || r.title?.trim() || i.title,
              price: i.price || r.price?.trim() || "",
            },
          });
        })
        .catch(() => {});
    }
  }, [list, q.data, requestPreview, push]);

  const onPhotoFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const img = new Image();
      img.onload = () => {
        const maxSize = 480;
        const scale = Math.min(1, maxSize / Math.max(img.width || 1, img.height || 1));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          setDraft(d => ({ ...d, image: reader.result as string }));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        setDraft(d => ({ ...d, image: compressed }));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const save = async () => {
    if (savingRef.current) return;
    let url = draft.url.trim();
    if (!url) return;
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`;
    savingRef.current = true;
    setSaving(true);
    const resolved = await resolveShoppingImage(draft, url, navigator.onLine, requestPreview);
    const tag = tagFromUrl(url);
    const item: Item = {
      id: draft.id || crypto.randomUUID(),
      url,
      title: resolved.title.trim() || titleFromUrl(url) || t("Article", "Item"),
      image: resolved.image,
      price: resolved.price.trim(),
      tag,
      bought: list.find(i => i.id === draft.id)?.bought ?? false,
    };
    if (isSample(item.id)) item.id = crypto.randomUUID();
    push({ kind: "upsert", item });
    setOpen(false);
    setDraft(empty);
    savingRef.current = false;
    setSaving(false);
  };

  const toggle = (id: string) => {
    const i = list.find(x => x.id === id);
    if (i) push({ kind: "upsert", item: { ...i, id: isSample(id) ? crypto.randomUUID() : id, bought: !i.bought } });
  };

  const card = (i: Item) => (
    <li key={i.id} className={`overflow-hidden rounded-2xl bg-card shadow-sm transition active:scale-95 ${i.bought ? "opacity-60" : ""}`}>
      <a href={i.url} target="_blank" rel="noopener noreferrer" className="block aspect-square bg-muted" aria-label={i.title}>
        {(isSample(i.id) || isUsableImage(i.image, i.url)) && !failedImages.has(i.image) ? <img
          src={i.image}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          className="size-full object-cover"
          onError={() => {
            setFailedImages(previous => new Set(previous).add(i.image));
          }}
        /> : <span className="grid size-full place-items-center text-muted-foreground" aria-label={t("Photo indisponible", "Photo unavailable")}><ImagePlus className="size-8" /></span>}
      </a>
      <div className="flex items-start gap-1 p-2">
        <button
          type="button"
          onClick={() => toggle(i.id)}
          aria-pressed={i.bought}
          aria-label={t("Acheté", "Purchased")}
          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border ${i.bought ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}
        >
          <Check className="size-3.5" />
        </button>
        <div className="min-w-0 flex-1">
          <p className={`line-clamp-2 text-xs font-medium leading-snug sm:text-sm ${i.bought ? "line-through" : ""}`}>{i.title}</p>
          {i.price && <p className="text-xs font-semibold text-primary sm:text-sm">{i.price}</p>}
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button type="button" className="grid size-6 shrink-0 place-items-center text-muted-foreground" aria-label={t("Options", "Options")}>
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => { setDraft({ id: i.id, url: i.url, title: i.title, image: i.image, price: i.price ?? "" }); setOpen(true); }}>
              <Pencil className="size-4" />{t("Modifier", "Edit")}
            </DropdownMenuItem>
            <DropdownMenuItem className="text-destructive" onSelect={() => { if (!isSample(i.id)) push({ kind: "delete", id: i.id }); }}>
              <Trash2 className="size-4" />{t("Supprimer", "Delete")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </li>
  );

  return (
    <section className="mx-auto max-w-md space-y-3" aria-label={t("Liste d'achats", "Shopping list")}>
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg">{t("Liste d'achats", "Shopping list")}</h2>
          {todoTotal > 0 && (
            <p className="text-xs font-medium text-primary">
              {t("Total à acheter", "Total to buy")}: ${todoTotal.toFixed(2)}
            </p>
          )}
        </div>
        <Button size="icon" className="rounded-full" onClick={() => { setDraft(empty); setOpen(true); }} aria-label={t("Ajouter un lien", "Add a link")}>
          <Plus className="size-5" />
        </Button>
      </div>
      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {tags.map(tag => (
          <button
            key={tag}
            type="button"
            onClick={() => setFilter(tag)}
            aria-pressed={filter === tag}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm transition active:scale-95 ${filter === tag ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
          >
            {tag === "Tout" ? t("Tout", "All") : tag}
          </button>
        ))}
      </div>
      {items && !todo.length && (
        <p className="text-center text-sm text-muted-foreground">
          {t("Rien à acheter ici. Appuyez sur + pour coller un lien.", "Nothing to buy here. Tap + to paste a link.")}
        </p>
      )}
      <ul className="grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3">{todo.map(card)}</ul>
      {bought.length > 0 && (
        <div>
          <button type="button" onClick={() => setShowBought(v => !v)} className="flex w-full items-center gap-1 py-1 text-sm text-muted-foreground" aria-expanded={showBought}>
            <ChevronDown className={`size-4 transition ${showBought ? "rotate-180" : ""}`} />
            {t("Acheté", "Bought")} ({bought.length})
          </button>
          {showBought && <ul className="mt-2 grid grid-cols-3 gap-2 sm:grid-cols-2 sm:gap-3">{bought.map(card)}</ul>}
        </div>
      )}
      <Dialog open={open} onOpenChange={value => { if (!savingRef.current) setOpen(value); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{draft.id ? t("Modifier l'article", "Edit item") : t("Ajouter par lien", "Add by link")}</DialogTitle>
            <DialogDescription>
              {t("Collez le lien du produit ; la photo et le titre du produit sont récupérés automatiquement.", "Paste the product link; the product photo and title are fetched automatically.")}
            </DialogDescription>
          </DialogHeader>
          <fieldset disabled={saving} className="space-y-3">
            <Input
              type="text"
              inputMode="url"
              autoFocus
              placeholder="https://www.amazon.com/…"
              value={draft.url}
              onChange={e => onUrl(e.target.value)}
              aria-label={t("Lien du produit", "Product link")}
            />
            <Input
              placeholder={t("Titre", "Title")}
              value={draft.title}
              onChange={e => setDraft(d => ({ ...d, title: e.target.value }))}
              aria-label={t("Titre", "Title")}
            />
            <Input
              placeholder={t("Prix", "Price")}
              value={draft.price}
              onChange={e => setDraft(d => ({ ...d, price: e.target.value }))}
              aria-label={t("Prix", "Price")}
            />
            <div className="flex gap-2">
              <Input
                type="url"
                placeholder={t("Lien de l'image (facultatif)", "Image link (optional)")}
                value={draft.image}
                onChange={e => setDraft(d => ({ ...d, image: e.target.value }))}
                aria-label={t("Lien de l'image", "Image link")}
              />
              <Button type="button" variant="outline" size="icon" onClick={() => fileInputRef.current?.click()} aria-label={t("Choisir une photo", "Choose photo")}>
                <ImagePlus className="size-4" />
              </Button>
              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={onPhotoFile} />
            </div>
            {draft.image && <img src={draft.image} alt="" referrerPolicy="no-referrer" className="mx-auto h-32 rounded-xl object-contain" />}
            {loading && <p className="text-center text-xs text-muted-foreground">{t("Recherche de la photo et du titre…", "Fetching photo and title…")}</p>}
            <Button className="w-full" disabled={!draft.url.trim() || saving} onClick={save}>
              {saving ? t("Enregistrement…", "Saving…") : t("Enregistrer", "Save")}
            </Button>
          </fieldset>
        </DialogContent>
      </Dialog>
    </section>
  );
}
