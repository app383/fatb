import { useLang, localize, tr, appLocale } from "@/lib/i18n";
import { useState, type FormEvent } from "react";
import { Camera, Plus, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useRows, useInsertRow, useDeleteRow } from "@/lib/db";
import { uploadMedia, removeMedia, useMediaUrl } from "@/lib/storage";
import { usePregnancy } from "@/hooks/use-profile";
import { toIsoDate } from "@/lib/pregnancy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
const albums = [
  { category: "Famille", legacy: "Family", name: "Famille", emoji: "👨‍👩‍👧" },
  {
    category: "Échographie",
    legacy: "Ultrasound",
    name: "Échographie",
    emoji: "🩺",
  },
  {
    category: "Ventre Rond",
    legacy: "Belly Bump",
    name: "Ventre Rond",
    emoji: "🤰",
  },
  {
    category: "Étapes de Bébé",
    legacy: "Baby Milestones",
    name: "Étapes de Bébé",
    emoji: "👶",
  },
  {
    category: "Chambre de Bébé",
    legacy: "Nursery",
    name: "Chambre",
    emoji: "🧸",
  },
] as const;
function Photo({
  path,
  alt,
  className,
}: {
  path: string | null;
  alt: string;
  className: string;
}) {
  useLang();
  const media = useMediaUrl(path);
  const [failed, setFailed] = useState(false);
  return media.data && !failed ? (
    <img
      src={media.data}
      alt={localize(alt)}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  ) : (
    <div
      className={`${className} flex items-center justify-center bg-muted text-muted-foreground`}
    >
      <Camera className="size-7" aria-label={tr("Photo indisponible")} />
    </div>
  );
}
export function PhotoAlbumsCarousel() {
  useLang();
  const query = useRows("journal_entries", {
    orderBy: "logged_at",
    ascending: false,
  });
  const insert = useInsertRow("journal_entries", "Photo ajoutée à l'album");
  const remove = useDeleteRow("journal_entries", "Photo supprimée");
  const { week } = usePregnancy();
  const [albumIndex, setAlbumIndex] = useState<number | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState<string>("Ventre Rond");
  const [title, setTitle] = useState("");
  const [date, setDate] = useState(toIsoDate(new Date()));
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const album = albumIndex === null ? null : albums[albumIndex];
  const entries = (query.data ?? []).filter(
    (e) =>
      !!e.photo_path?.trim() &&
      !/^(content:|file:|android\.resource:)/i.test(e.photo_path),
  );
  const matching = (a: (typeof albums)[number]) =>
    entries.filter((e) =>
      [a.category, a.legacy].some(
        (c) => c.toLocaleLowerCase() === e.category?.trim().toLocaleLowerCase(),
      ),
    );
  const photos = album ? matching(album) : [];
  const index = photos.findIndex((e) => e.id === viewerId);
  const active = photos[index];
  async function save(e: FormEvent) {
    e.preventDefault();
    if (!file || busy) return;
    setBusy(true);
    let path: string | null = null;
    try {
      if (!file.type.startsWith("image/"))
        throw new Error("Veuillez sélectionner une photo.");
      path = await uploadMedia(file, "journal");
      await insert.mutateAsync({
        title: title.trim() || category,
        category,
        entry_date: date,
        logged_at: new Date(`${date}T12:00`).toISOString(),
        week_number: week,
        photo_path: path,
      });
      setAdding(false);
      setFile(null);
      setTitle("");
    } catch (error) {
      if (path) await removeMedia(path).catch(() => {});
      toast.error(localize(error instanceof Error ? error.message : "Ajout impossible"));
    } finally {
      setBusy(false);
    }
  }
  async function deletePhoto() {
    if (!active || !window.confirm(localize("Supprimer cette photo de l'album ?")))
      return;
    try {
      await remove.mutateAsync(active.id);
      setViewerId(null);
      await removeMedia(active.photo_path);
    } catch {}
  }
  return (
    <section className="card-soft overflow-hidden py-4">
      <div className="mb-4 flex items-center justify-between gap-2 px-4">
        <h2 className="text-base">{tr("📸 Albums Photos Bébé & Grossesse")}</h2>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0"
          aria-label={tr("Ajouter une photo")}
          onClick={() => setAdding(true)}
        >
          <Plus className="size-5" />
        </Button>
      </div>
      {query.isError && (
        <Button variant="ghost" onClick={() => query.refetch()}>
          {tr("Albums indisponibles — Réessayer")}</Button>
      )}
      <div className="grid grid-cols-2 gap-3 px-4 pb-2 sm:grid-cols-3 md:grid-cols-4">
        {albums.map((a, i) => {
          const photos = matching(a);
          const latest = photos[0];
          return (
            <button
              key={a.category}
              className="space-y-1.5 rounded-2xl border border-border bg-background p-2 text-left transition hover:bg-accent"
              aria-label={localize(`Ouvrir l'album ${a.name}, ${photos.length} photos`)}
              onClick={() => {
                setAlbumIndex(i);
                setViewerId(null);
              }}
            >
              <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-accent">
                {latest ? (
                  <Photo
                    key={latest.photo_path}
                    path={latest.photo_path}
                    alt={localize(a.name)}
                    className="size-full object-cover"
                  />
                ) : (
                  <span className="flex size-full items-center justify-center text-3xl">
                    {localize(a.emoji)}
                  </span>
                )}
              </div>
              <span className="block text-sm font-semibold">{localize(a.name)}</span>
              <span className="flex items-center justify-between gap-1 text-xs text-muted-foreground">
                <span className="rounded-full bg-muted px-2 py-0.5">{localize(query.isPending ? "…" : `${photos.length} photos`)}</span>
                {localize(latest && <span>{localize(new Date(latest.entry_date).toLocaleDateString(appLocale(), { day: "numeric", month: "short" }))}</span>)}
              </span>
            </button>
          );
        })}
      </div>
      <Dialog
        open={!!album}
        onOpenChange={(v) => {
          if (!v) {
            setAlbumIndex(null);
            setViewerId(null);
          }
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {localize(album?.emoji)} {localize(album?.category)}
            </DialogTitle>
            <DialogDescription>
              {localize(active
                ? active.title
                : `${photos.length} photos • Vos souvenirs précieux`)}
            </DialogDescription>
          </DialogHeader>
          {active ? (
            <div className="space-y-3">
              <Photo
                key={active.photo_path}
                path={active.photo_path}
                alt={localize(active.title)}
                className="max-h-[55dvh] min-h-40 w-full rounded-2xl object-contain"
              />
              <p className="text-center text-xs text-muted-foreground">
                {localize(active.entry_date)} • {localize(index + 1)} / {localize(photos.length)}
              </p>
              <div className="flex justify-between gap-2">
                <Button
                  variant="soft"
                  size="icon"
                  className="size-11"
                  aria-label={tr("Photo précédente")}
                  disabled={index <= 0}
                  onClick={() => setViewerId(photos[index - 1]!.id)}
                >
                  <ChevronLeft className="size-4" />
                </Button>
                <Button variant="ghost" onClick={() => setViewerId(null)}>
                  {tr("Grille")}</Button>
                <Button
                  variant="ghost"
                  size="icon"
                  className="size-11"
                  aria-label={tr("Supprimer la photo")}
                  disabled={remove.isPending}
                  onClick={deletePhoto}
                >
                  <Trash2 className="size-4" />
                </Button>
                <Button
                  variant="soft"
                  size="icon"
                  className="size-11"
                  aria-label={tr("Photo suivante")}
                  disabled={index >= photos.length - 1}
                  onClick={() => setViewerId(photos[index + 1]!.id)}
                >
                  <ChevronRight className="size-4" />
                </Button>
              </div>
            </div>
          ) : (
            <>
              {!photos.length && (
                <p className="rounded-2xl bg-muted p-6 text-center text-sm text-muted-foreground">
                  {tr("Aucun souvenir pour le moment. Ajoutez votre première photo.")}</p>
              )}
              <div className="grid grid-cols-3 gap-2">
                {photos.map((p) => (
                  <button
                    key={p.id}
                    aria-label={localize(`Voir ${p.title}`)}
                    onClick={() => setViewerId(p.id)}
                  >
                    <Photo
                      path={p.photo_path}
                      alt={localize(p.title)}
                      className="aspect-square w-full rounded-xl object-cover"
                    />
                  </button>
                ))}
              </div>
              <Button
                className="min-h-11"
                onClick={() => {
                  if (album) setCategory(album.category);
                  setAdding(true);
                }}
              >
                <Plus className="size-4" />
                {tr("Ajouter une photo")}</Button>
            </>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={adding}
        onOpenChange={(v) => {
          if (!busy) setAdding(v);
        }}
      >
        <DialogContent className="max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{tr("Ajouter une photo")}</DialogTitle>
            <DialogDescription>
              {tr("Un souvenir de votre grossesse, à garder précieusement.")}</DialogDescription>
          </DialogHeader>
          <form onSubmit={save} className="space-y-3">
            <label className="block space-y-1 text-sm">
              <span>{tr("Photo")}</span>
              <Input
                type="file"
                accept="image/*"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{tr("Prendre une photo")}</span>
              <Input
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
            </label>
            {file && (
              <p className="break-all text-xs text-muted-foreground">
                {localize(file.name)}
              </p>
            )}
            <label className="block space-y-1 text-sm">
              <span>{tr("Catégorie")}</span>
              <select
                className="h-11 w-full rounded-lg border border-border bg-background px-3"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                {albums.map((a) => (
                  <option key={a.category} value={a.category}>{localize(a.category)}</option>
                ))}
              </select>
            </label>
            <label className="block space-y-1 text-sm">
              <span>{tr("Titre")}</span>
              <Input value={title} onChange={(e) => setTitle(e.target.value)} />
            </label>
            <label className="block space-y-1 text-sm">
              <span>{tr("Date")}</span>
              <Input
                required
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </label>
            <Button
              type="submit"
              className="min-h-11 w-full"
              disabled={busy || !file}
            >
              {localize(busy ? "Enregistrement…" : "Enregistrer")}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
