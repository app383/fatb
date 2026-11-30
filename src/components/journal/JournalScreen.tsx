import { useLang, tr, localize } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { Grid2X2, Images, List, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { usePregnancy } from "@/hooks/use-profile";
import {
  type Row,
  useDeleteRow,
  useInsertRow,
  useRows,
  useUpdateRow,
} from "@/lib/db";
import { formatDate, toIsoDate } from "@/lib/pregnancy";
import { removeMedia, uploadMedia, useMediaUrl } from "@/lib/storage";

type Entry = Row<"journal_entries">;
type MediaKind = "photo" | "audio" | "video";

const categories = [
  "Ventre Rond",
  "Échographie",
  "Étapes de Bébé",
  "Album Vidéo 🎥",
  "Chambre de Bébé",
  "Famille",
];

const legacyCategories = [
  "Belly Bump",
  "Ultrasound",
  "Baby Milestones",
  "Video Album 🎥",
  "Nursery",
  "Family",
];

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\s/g, "")
    .toLowerCase();
}

function categoryOf(value: string | null) {
  const candidate = value || "Ventre Rond";
  const index = categories.findIndex(
    (category, i) =>
      normalize(category) === normalize(candidate) ||
      normalize(legacyCategories[i] ?? "") === normalize(candidate),
  );
  return categories[index] ?? candidate;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "Veuillez réessayer.";
}

/** removeMedia does not throw storage errors, so verify its result separately
 * in the shared helper if strict deletion guarantees are required.
 */
async function removePaths(paths: Array<string | null>) {
  await Promise.all([...new Set(paths.filter((p): p is string => !!p))].map(removeMedia));
}

function Media({
  path,
  kind,
  title,
}: {
  path: string;
  kind: MediaKind;
  title: string;
}) {
  useLang();
  const media = useMediaUrl(path);

  if (media.isPending) {
    return <div className="h-20 animate-pulse rounded-xl bg-muted" />;
  }
  if (!media.data) {
    return (
      <p className="text-sm text-muted-foreground" role="status">
        {tr("Média indisponible.")}</p>
    );
  }

  if (kind === "photo") {
    return (
      <a
        href={media.data}
        target="_blank"
        rel="noreferrer"
        aria-label={localize(`Ouvrir la photo : ${title}`)}
      >
        <img
          src={media.data}
          alt={localize(title)}
          loading="lazy"
          className="max-h-96 w-full rounded-2xl object-cover"
        />
      </a>
    );
  }

  return kind === "video" ? (
    <video
      controls
      playsInline
      preload="metadata"
      src={media.data}
      aria-label={localize(`Vidéo : ${title}`)}
      className="max-h-96 w-full rounded-2xl bg-muted"
    />
  ) : (
    <div className="rounded-2xl bg-surface p-3">
      <p className="mb-2 text-sm font-medium">{tr("Note Vocale —")}{" "}{localize(title)}</p>
      <audio
        controls
        preload="metadata"
        src={media.data}
        aria-label={localize(`Note vocale : ${title}`)}
        className="w-full"
      />
    </div>
  );
}

function VoiceRecorder({
  disabled,
  onRecorded,
}: {
  disabled: boolean;
  onRecorded: (file: File) => void;
}) {
  useLang();
  const recorder = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const mounted = useRef(true);
  const [recording, setRecording] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    mounted.current = true;
    setSupported(
      typeof MediaRecorder !== "undefined" &&
        !!navigator.mediaDevices?.getUserMedia,
    );
    return () => {
      mounted.current = false;
      if (recorder.current?.state === "recording") recorder.current.stop();
      stream.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  async function start() {
    setRequesting(true);
    let activeStream: MediaStream | null = null;

    try {
      activeStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mounted.current) {
        activeStream.getTracks().forEach((track) => track.stop());
        return;
      }

      stream.current = activeStream;
      const mimeType = ["audio/webm", "audio/mp4", "audio/ogg"].find((type) =>
        MediaRecorder.isTypeSupported(type),
      );
      const next = mimeType
        ? new MediaRecorder(activeStream, { mimeType })
        : new MediaRecorder(activeStream);

      const chunks: Blob[] = [];
      next.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      next.onstop = () => {
        activeStream?.getTracks().forEach((track) => track.stop());
        if (!mounted.current) return;
        setRecording(false);
        const type = next.mimeType || chunks[0]?.type || "audio/webm";
        const extension = type.includes("mp4")
          ? "mp4"
          : type.includes("ogg")
            ? "ogg"
            : "webm";
        const blob = new Blob(chunks, { type });
        if (blob.size) {
          onRecorded(new File([blob], `note.${extension}`, { type }));
        }
      };
      next.onerror = () => {
        activeStream?.getTracks().forEach((track) => track.stop());
        if (mounted.current) {
          setRecording(false);
          toast.error(localize("Enregistrement vocal impossible."));
        }
      };
      recorder.current = next;
      next.start();
      setRecording(true);
    } catch (error) {
      activeStream?.getTracks().forEach((track) => track.stop());
      if (mounted.current) {
        toast.error(localize("Microphone indisponible"), {
          description: localize(errorMessage(error)),
        });
      }
    } finally {
      if (mounted.current) setRequesting(false);
    }
  }

  if (!supported) {
    return (
      <p className="text-sm text-muted-foreground">
        {tr("Enregistrement vocal indisponible sur ce navigateur.")}</p>
    );
  }

  return (
    <Button
      type="button"
      variant={recording ? "alert" : "soft"}
      disabled={disabled || requesting}
      className="min-h-11"
      onClick={() => {
        if (recording) recorder.current?.stop();
        else void start();
      }}
    >
      {localize(requesting
        ? "Autorisation du microphone…"
        : recording
          ? "Arrêter l’enregistrement"
          : "Enregistrer une note vocale")}
    </Button>
  );
}

function Editor({
  entry,
  defaultWeek,
  onClose,
}: {
  entry: Entry | null;
  defaultWeek: number;
  onClose: () => void;
}) {
  useLang();
  const insert = useInsertRow("journal_entries", "Souvenir ajouté");
  const update = useUpdateRow("journal_entries", "Souvenir modifié");
  const [title, setTitle] = useState(entry?.title ?? "");
  const [reflection, setReflection] = useState(entry?.reflection ?? "");
  const [date, setDate] = useState(entry?.entry_date ?? toIsoDate(new Date()));
  const [week, setWeek] = useState(entry?.week_number ?? defaultWeek);
  const [category, setCategory] = useState(categoryOf(entry?.category ?? null));
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Partial<Record<MediaKind, File>>>({});
  const [removed, setRemoved] = useState<MediaKind[]>([]);

  function attach(kind: MediaKind, file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith(`${kind === "photo" ? "image" : kind}/`)) {
      toast.error(localize("Ce format de fichier n’est pas compatible."));
      return;
    }
    setFiles((previous) => ({ ...previous, [kind]: file }));
    setRemoved((previous) => previous.filter((item) => item !== kind));
    if (kind === "video") setCategory("Album Vidéo 🎥");
  }

  function detach(kind: MediaKind) {
    setFiles((previous) => {
      const next = { ...previous };
      delete next[kind];
      return next;
    });
    setRemoved((previous) => [...previous, kind]);
  }

  async function save() {
    if (!title.trim() || !date || !Number.isInteger(week) || week < 1) return;

    setBusy(true);
    const uploaded: string[] = [];
    let persisted = false;

    try {
      const paths = {
        photo: entry?.photo_path ?? null,
        audio: entry?.audio_path ?? null,
        video: entry?.video_path ?? null,
      };

      for (const kind of ["photo", "audio", "video"] as const) {
        if (removed.includes(kind)) paths[kind] = null;
        const file = files[kind];
        if (file) {
          const path = await uploadMedia(
            file,
            kind === "photo" ? "journal" : kind === "audio" ? "voice" : "video",
          );
          uploaded.push(path);
          paths[kind] = path;
        }
      }

      const values = {
        title: title.trim(),
        reflection: reflection.trim(),
        entry_date: date,
        week_number: week,
        category,
        photo_path: paths.photo,
        audio_path: paths.audio,
        video_path: paths.video,
      };

      if (entry) {
        await update.mutateAsync({ id: entry.id, values });
      } else {
        await insert.mutateAsync({
          ...values,
          logged_at: new Date().toISOString(),
        });
      }
      persisted = true;

      if (entry) {
        await removePaths([
          entry.photo_path !== paths.photo ? entry.photo_path : null,
          entry.audio_path !== paths.audio ? entry.audio_path : null,
          entry.video_path !== paths.video ? entry.video_path : null,
        ]);
      }
      onClose();
    } catch (error) {
      if (!persisted) await removePaths(uploaded);
      toast.error(localize("Impossible de terminer l’enregistrement"), {
        description: localize(errorMessage(error)),
      });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {localize(entry ? "Modifier le souvenir" : "Ajouter un souvenir")}
          </DialogTitle>
          <DialogDescription>
            {tr("Photos, notes & chronologie de votre grossesse.")}</DialogDescription>
        </DialogHeader>

        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <fieldset disabled={busy} className="space-y-4">
            <label className="block space-y-2 text-sm">
              <span>{tr("Titre")}</span>
              <Input
                required
                value={title}
                onChange={(event) => setTitle(event.target.value)}
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="block space-y-2 text-sm">
                <span>{tr("Date du souvenir")}</span>
                <Input
                  required
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                />
              </label>
              <label className="block space-y-2 text-sm">
                <span>{tr("Semaine")}</span>
                <Input
                  required
                  type="number"
                  min={1}
                  step={1}
                  value={week}
                  onChange={(event) => setWeek(Number(event.target.value))}
                />
              </label>
            </div>

            <label className="block space-y-2 text-sm">
              <span>{tr("Catégorie de l'Album")}</span>
              <select
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="min-h-11 w-full rounded-xl border border-border bg-background px-3 text-foreground"
              >
                {!categories.includes(category) && (
                  <option value={category}>{localize(category)}</option>
                )}
                {categories.map((item) => (
                  <option key={item} value={item}>{localize(item)}</option>
                ))}
              </select>
            </label>

            <label className="block space-y-2 text-sm">
              <span>{tr("Note détaillée / Légende")}</span>
              <Textarea
                rows={4}
                value={reflection}
                onChange={(event) => setReflection(event.target.value)}
              />
            </label>

            <section className="space-y-3" aria-label={tr("Médias Attachés")}>
              <h3 className="text-base">{tr("Médias Attachés")}</h3>

              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Caméra", capture: true },
                  { label: "Galerie", capture: false },
                ].map(({ label, capture }) => (
                  <label
                    key={label}
                    className="relative flex min-h-11 cursor-pointer items-center rounded-xl border border-border bg-surface px-4 text-sm focus-within:ring-2 focus-within:ring-ring"
                  >
                    {localize(label)}
                    <input
                      aria-label={localize(label)}
                      type="file"
                      accept="image/*"
                      {...(capture ? { capture: "environment" as const } : {})}
                      className="absolute inset-0 cursor-pointer opacity-0"
                      onChange={(event) => {
                        attach("photo", event.target.files?.[0]);
                        event.target.value = "";
                      }}
                    />
                  </label>
                ))}

                <label className="relative flex min-h-11 cursor-pointer items-center rounded-xl border border-border bg-surface px-4 text-sm focus-within:ring-2 focus-within:ring-ring">
                  {tr("Vidéo")}<input
                    aria-label={tr("Joindre une vidéo")}
                    type="file"
                    accept="video/*"
                    className="absolute inset-0 cursor-pointer opacity-0"
                    onChange={(event) => {
                      attach("video", event.target.files?.[0]);
                      event.target.value = "";
                    }}
                  />
                </label>
              </div>

              <VoiceRecorder
                disabled={busy}
                onRecorded={(file) => attach("audio", file)}
              />

              {(["photo", "audio", "video"] as const).map((kind) => {
                const existing =
                  kind === "photo"
                    ? entry?.photo_path
                    : kind === "audio"
                      ? entry?.audio_path
                      : entry?.video_path;
                const file = files[kind];
                if (removed.includes(kind) || (!existing && !file)) return null;

                return (
                  <div
                    key={kind}
                    className="space-y-2 rounded-xl border border-border p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 truncate text-sm">
                        {localize(file?.name ??
                          (kind === "photo"
                            ? "Photo jointe"
                            : kind === "audio"
                              ? "Note vocale jointe"
                              : "Vidéo jointe"))}
                      </p>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="min-h-11 min-w-11"
                        aria-label={localize(`Retirer ${
                          kind === "photo"
                            ? "la photo"
                            : kind === "audio"
                              ? "la note vocale"
                              : "la vidéo"
                        }`)}
                        onClick={() => detach(kind)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    {localize(!file && existing && (
                      <Media kind={kind} path={existing} title={localize(title)} />
                    ))}
                  </div>
                );
              })}
            </section>
          </fieldset>

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              disabled={busy}
              onClick={onClose}
            >
              {tr("Annuler")}</Button>
            <Button type="submit" disabled={busy || !title.trim()}>
              {localize(busy ? "Enregistrement…" : "Enregistrer")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function JournalScreen() {
  useLang();
  const { momName, dadName, week } = usePregnancy();
  const entries = useRows("journal_entries", { orderBy: "logged_at" });
  const deletion = useDeleteRow("journal_entries", "Souvenir supprimé");
  const [album, setAlbum] = useState("Tout");
  const [grid, setGrid] = useState(false);
  const [editor, setEditor] = useState<{ entry: Entry | null } | null>(null);
  const [target, setTarget] = useState<Entry | null>(null);
  const [deleting, setDeleting] = useState(false);

  const filtered = (entries.data ?? []).filter(
    (entry) => album === "Tout" || categoryOf(entry.category) === album,
  );

  async function deleteEntry() {
    if (!target) return;
    setDeleting(true);
    try {
      // Remove the row first so a failed database request cannot leave a
      // visible entry pointing at files that have already been deleted.
      await deletion.mutateAsync(target.id);
      await removePaths([
        target.photo_path,
        target.audio_path,
        target.video_path,
      ]);
      setTarget(null);
    } catch (error) {
      toast.error(localize("Suppression impossible"), {
        description: localize(errorMessage(error)),
      });
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5 pb-8">
      <PageHeader
        title={tr("Album Photo & Souvenirs")}
        subtitle={localize(`Photos, notes & chronologie de ${momName} et ${dadName}`)}
        icon={<Images />}
        action={
          <Button
            variant="ghost"
            size="icon"
            className="min-h-11 min-w-11"
            aria-label={localize(grid ? "Vue chronologique" : "Vue grille")}
            onClick={() => setGrid(!grid)}
          >
            {grid ? <List /> : <Grid2X2 />}
          </Button>
        }
      />

      <section className="soft-gradient rounded-3xl p-5">
        <p className="text-sm font-medium text-primary">{tr("Semaine")}{" "}{localize(week)}</p>
        <h2 className="mt-1 text-xl">{tr("Chaque souvenir compte")}</h2>
        <Button
          className="mt-4 min-h-11"
          onClick={() => setEditor({ entry: null })}
        >
          <Plus className="mr-2 size-4" />
          {tr("Ajouter un souvenir")}</Button>
      </section>

      <div
        className="flex flex-wrap gap-2 pb-2"
        aria-label={tr("Catégorie de l'Album")}
      >
        {["Tout", ...categories].map((category) => (
          <Button
            key={category}
            variant={album === category ? "default" : "soft"}
            aria-pressed={album === category}
            className="min-h-11 shrink-0 rounded-full"
            onClick={() => setAlbum(category)}
          >
            {localize(category)}
          </Button>
        ))}
      </div>

      {localize(entries.isPending ? (
        <div
          className="h-56 animate-pulse rounded-3xl bg-muted"
          role="status"
          aria-label={tr("Chargement des souvenirs")}
        />
      ) : entries.isError ? (
        <div className="card-soft space-y-3 p-6" role="alert">
          <p>{tr("Impossible de charger vos souvenirs.")}</p>
          <Button variant="soft" onClick={() => void entries.refetch()}>
            {tr("Réessayer")}</Button>
        </div>
      ) : filtered.length === 0 ? (
        <section className="card-soft space-y-4 p-8 text-center">
          <p className="text-5xl" aria-hidden="true">
            {localize(album.includes("Vidéo") ? "🎬" : "📸")}
          </p>
          <h2 className="text-xl">{tr("Aucun souvenir dans '")}{localize(album)}'</h2>
          <p className="text-sm text-muted-foreground">
            {tr("Ajoutez une photo avec sa date et une note détaillée à cet album.")}</p>
          <Button onClick={() => setEditor({ entry: null })}>
            {tr("Ajouter un souvenir")}</Button>
        </section>
      ) : (
        <div className={grid ? "grid grid-cols-2 gap-3" : "space-y-5"}>
          {filtered.map((entry) => (
            <article
              key={entry.id}
              className={`card-soft min-w-0 overflow-hidden ${grid ? "p-3" : "p-4"}`}
            >
              <div className="space-y-3">
                <p className="text-xs font-medium text-primary">
                  {localize(categoryOf(entry.category))}
                </p>

                {localize(entry.photo_path && (
                  <Media kind="photo" path={entry.photo_path} title={localize(entry.title)} />
                ))}
                {localize(entry.video_path && (
                  <Media kind="video" path={entry.video_path} title={localize(entry.title)} />
                ))}
                {localize(entry.audio_path && (
                  <Media kind="audio" path={entry.audio_path} title={localize(entry.title)} />
                ))}

                <div>
                  <h2 className="break-words text-lg">{localize(entry.title)}</h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {localize(formatDate(entry.entry_date))} {tr("• Semaine")}{" "}{localize(entry.week_number)}
                  </p>
                </div>

                {entry.reflection && (
                  <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground">
                    {localize(entry.reflection)}
                  </p>
                )}

                <div className="flex justify-end gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    aria-label={localize(`Modifier ${entry.title}`)}
                    onClick={() => setEditor({ entry })}
                  >
                    <Pencil className="size-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="min-h-11 min-w-11"
                    aria-label={localize(`Supprimer ${entry.title}`)}
                    onClick={() => setTarget(entry)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      ))}

      {localize(editor && (
        <Editor
          entry={editor.entry}
          defaultWeek={Math.max(1, week)}
          onClose={() => setEditor(null)}
        />
      ))}

      <Dialog
        open={!!target}
        onOpenChange={(open) => !open && !deleting && setTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{tr("Supprimer le souvenir ?")}</DialogTitle>
            <DialogDescription>
              {tr("Voulez-vous vraiment supprimer '")}{localize(target?.title)}{tr("' ? Cette action est irréversible.")}</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              disabled={deleting}
              onClick={() => setTarget(null)}
            >
              {tr("Annuler")}</Button>
            <Button
              variant="alert"
              disabled={deleting}
              onClick={() => void deleteEntry()}
            >
              {localize(deleting ? "Suppression…" : "Supprimer")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
