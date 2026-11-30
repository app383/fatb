// "Évolution semaine par semaine": one bump photo per week (S1–S42) + before/after comparison.
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, ImagePlus, Trash2, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useDeleteRow, useInsertRow, useRows, useUpdateRow } from "@/lib/db";
import { removeMedia, uploadMedia, useMediaUrl } from "@/lib/storage";
import { toIsoDate } from "@/lib/pregnancy";
import { usePregnancy } from "@/hooks/use-profile";
import { BUMP_CATEGORY, compressImage } from "@/utils/bumpPhotoStorage";
import { WeekGrid } from "@/components/today/WeekGrid";
import { tr, useLang, localize } from "@/lib/i18n";

function Photo({ path, alt, className }: { path: string | null; alt: string; className?: string }) {
  useLang();
  const { data: url } = useMediaUrl(path);
  if (!url) return <div className={`animate-pulse-soft bg-muted ${className ?? ""}`} />;
  return <img src={url} alt={localize(alt)} className={className} draggable={false} />;
}

export function BumpPhotoJournal({ className }: { className?: string }) {
  useLang();
  const { week: currentWeek } = usePregnancy();
  const [week, setWeek] = useState(() => Math.min(42, Math.max(1, currentWeek)));
  useEffect(() => setWeek(Math.min(42, Math.max(1, currentWeek))), [currentWeek]);
  const rows = useRows("journal_entries", { orderBy: "week_number", ascending: true });
  const insert = useInsertRow("journal_entries", tr("Photo enregistrée"));
  const update = useUpdateRow("journal_entries");
  const remove = useDeleteRow("journal_entries", tr("Photo supprimée"));
  const photos = useMemo(() => {
    const m = new Map<number, NonNullable<typeof rows.data>[number]>();
    for (const r of rows.data ?? []) if (r.category === BUMP_CATEGORY && r.photo_path) m.set(r.week_number, r);
    return m;
  }, [rows.data]);
  const current = photos.get(week);
  const [note, setNote] = useState("");
  useEffect(() => setNote(current?.reflection ?? ""), [current?.id, current?.reflection]);
  const [busy, setBusy] = useState(false);
  const camera = useRef<HTMLInputElement>(null);
  const gallery = useRef<HTMLInputElement>(null);

  async function save(file: File) {
    setBusy(true);
    let path: string | null = null;
    try {
      const blob = await compressImage(file);
      path = await uploadMedia(blob, "bump", `semaine-${week}-${Date.now()}.jpg`);
      if (current) {
        await update.mutateAsync({ id: current.id, values: { photo_path: path } });
        await removeMedia(current.photo_path);
      } else {
        await insert.mutateAsync({ title: `Ventre — Semaine ${week}`, reflection: note.trim(), entry_date: toIsoDate(new Date()), week_number: week, photo_path: path, category: BUMP_CATEGORY });
      }
    } catch {
      if (path) await removeMedia(path).catch(() => {});
      toast.error(tr("Impossible d'enregistrer la photo"));
    } finally {
      setBusy(false);
    }
  }
  const pick = (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void save(f); };

  const saved = [...photos.keys()].sort((a, b) => a - b);
  const [before, setBefore] = useState<number | null>(null);
  const [after, setAfter] = useState<number | null>(null);
  const b = before && photos.has(before) ? before : saved[0] ?? null;
  const a = after && photos.has(after) ? after : (photos.has(currentWeek) ? currentWeek : saved[saved.length - 1]) ?? null;
  const [split, setSplit] = useState(50);
  const [sideBySide, setSideBySide] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const drag = (clientX: number) => { const r = box.current?.getBoundingClientRect(); if (r) setSplit(Math.min(100, Math.max(0, ((clientX - r.left) / r.width) * 100))); };

  return (
    <section className={`card-soft space-y-4 p-5 ${className ?? ""}`}>
      <div>
        <p className="text-xs tracking-widest text-muted-foreground">{tr("JOURNAL PHOTOS")}</p>
        <h2 className="mt-1 text-lg">{tr("Évolution semaine par semaine")}</h2>
      </div>
      <div className="overflow-hidden rounded-2xl border-2 border-dashed border-[#C9A15B]/60">
        {current ? (
          <Photo path={current.photo_path} alt={localize(`Ventre à la semaine ${week}`)} className="aspect-[4/5] w-full object-cover" />
        ) : (
          <div className="grid aspect-[4/5] place-items-center p-4 text-center text-sm text-muted-foreground">
            <div className="space-y-3">
              <p>{tr("Aucune photo pour la semaine")}{" "}{localize(week)}</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button size="sm" disabled={busy} onClick={() => camera.current?.click()}><Camera className="size-4" />{tr("Prendre une photo")}</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => gallery.current?.click()}><ImagePlus className="size-4" />{tr("Choisir dans la galerie")}</Button>
              </div>
            </div>
          </div>
        )}
      </div>
      <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={pick} />
      <input ref={gallery} hidden type="file" accept="image/*" onChange={pick} />
      {current && (
        <div className="space-y-2">
          <Input aria-label={tr("Légende")} value={note} placeholder={tr("Une petite note pour cette semaine…")} onChange={(e) => setNote(e.target.value)} onBlur={() => { if (note !== current.reflection) update.mutate({ id: current.id, values: { reflection: note.trim() } }); }} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={busy} onClick={() => gallery.current?.click()}><RefreshCw className="size-4" />{tr("Remplacer")}</Button>
            <Button size="sm" variant="ghost" disabled={busy || remove.isPending} onClick={async () => { await remove.mutateAsync(current.id); await removeMedia(current.photo_path); }}><Trash2 className="size-4" />{tr("Supprimer")}</Button>
          </div>
        </div>
      )}
      {localize(busy && <p role="status" className="text-sm text-muted-foreground">{tr("Enregistrement…")}</p>)}
      <WeekGrid value={week} onChange={setWeek} current={currentWeek} marked={new Set(saved)} />

      <div className="space-y-3 border-t border-border pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base">{tr("Comparaison Avant / Après")}</h3>
          <div className="flex gap-1">
            <Button size="sm" variant={sideBySide ? "ghost" : "soft"} onClick={() => setSideBySide(false)}>{tr("Curseur interactif")}</Button>
            <Button size="sm" variant={sideBySide ? "soft" : "ghost"} onClick={() => setSideBySide(true)}>{tr("Côte à côte")}</Button>
          </div>
        </div>
        {saved.length < 2 || b == null || a == null ? (
          <p className="text-sm text-muted-foreground">{tr("Ajoutez au moins deux semaines pour comparer l'évolution.")}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <label className="space-y-1"><span className="text-xs text-muted-foreground">{tr("Avant")}</span>
                <select className="w-full rounded-lg border border-border bg-background p-2" value={b} onChange={(e) => setBefore(Number(e.target.value))}>{saved.map((w) => <option key={w} value={w}>{tr("Semaine")}{" "}{localize(w)}</option>)}</select>
              </label>
              <label className="space-y-1"><span className="text-xs text-muted-foreground">{tr("Après")}</span>
                <select className="w-full rounded-lg border border-border bg-background p-2" value={a} onChange={(e) => setAfter(Number(e.target.value))}>{saved.map((w) => <option key={w} value={w}>{tr("Semaine")}{" "}{localize(w)}</option>)}</select>
              </label>
            </div>
            {sideBySide ? (
              <div className="grid grid-cols-2 gap-2">
                <figure><Photo path={photos.get(b)!.photo_path} alt={localize(`Semaine ${b}`)} className="aspect-[4/5] w-full rounded-xl object-cover" /><figcaption className="mt-1 text-center text-xs">{tr("Avant · S")}{localize(b)}</figcaption></figure>
                <figure><Photo path={photos.get(a)!.photo_path} alt={localize(`Semaine ${a}`)} className="aspect-[4/5] w-full rounded-xl object-cover" /><figcaption className="mt-1 text-center text-xs">{tr("Après · S")}{localize(a)}</figcaption></figure>
              </div>
            ) : (
              <div
                ref={box}
                className="relative aspect-[4/5] touch-none select-none overflow-hidden rounded-xl"
                onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); drag(e.clientX); }}
                onPointerMove={(e) => { if (e.buttons) drag(e.clientX); }}
              >
                <Photo path={photos.get(a)!.photo_path} alt={localize(`Après, semaine ${a}`)} className="absolute inset-0 h-full w-full object-cover" />
                <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
                  <Photo path={photos.get(b)!.photo_path} alt={localize(`Avant, semaine ${b}`)} className="h-full w-full object-cover" />
                </div>
                <div className="absolute inset-y-0 w-1 -translate-x-1/2 bg-[#C9A15B]" style={{ left: `${split}%` }}>
                  <span className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-[#C9A15B] bg-background text-xs">⇆</span>
                </div>
                <span className="absolute left-2 top-2 rounded-full bg-background/80 px-2 py-0.5 text-xs">{tr("Avant · S")}{localize(b)}</span>
                <span className="absolute right-2 top-2 rounded-full bg-background/80 px-2 py-0.5 text-xs">{tr("Après · S")}{localize(a)}</span>
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
