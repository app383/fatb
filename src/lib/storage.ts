// Private file storage (photos, receipts, cards, voice notes). Files live under <space owner id>/<folder>/...
import { cacheWalletPhoto, readWalletPhoto, deleteWalletPhoto } from "@/utils/walletPhotoCache";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { currentSpaceOwnerId } from "@/hooks/use-space";

export const MEDIA_BUCKET = "media";

export async function uploadMedia(file: Blob, folder: string, filename?: string): Promise<string> {
  // Files live in the shared space folder so a linked partner sees them too.
  const uid = await currentSpaceOwnerId();
  const ext = (filename ?? (file as File).name ?? "file").split(".").pop() || "bin";
  const path = `${uid}/${folder}/${crypto.randomUUID()}.${ext.toLowerCase()}`;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, file, {
    contentType: file.type || undefined,
    upsert: false,
  });
  if (error) throw error;
  if (folder === "wallet") await cacheWalletPhoto(path, file).catch(() => undefined);
  return path;
}

export async function removeMedia(path: string | null | undefined) {
  if (!path) return;
  await supabase.storage.from(MEDIA_BUCKET).remove([path]);
  await deleteWalletPhoto(path).catch(() => undefined);
}

export async function signedUrl(path: string, expiresIn = 3600): Promise<string | null> {
  if (path.startsWith("data:") || path.startsWith("http")) return path;
  if (path.includes("/wallet/")) {
    const cached = await readWalletPhoto(path).catch(() => undefined);
    if (cached) return `data:${cached.type};base64,${await fileToBase64(cached)}`;
    const downloaded = await supabase.storage.from(MEDIA_BUCKET).download(path);
    if (downloaded.data) { await cacheWalletPhoto(path, downloaded.data).catch(() => undefined); return `data:${downloaded.data.type};base64,${await fileToBase64(downloaded.data)}`; }
  }
  const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrl(path, expiresIn);
  if (error) return null;
  return data.signedUrl;
}

/** Resolve a stored media path (or legacy data: URI) to a displayable URL. */
export function useMediaUrl(path: string | null | undefined) {
  return useQuery({
    queryKey: ["media-url", path],
    queryFn: () => path ? signedUrl(path) : Promise.resolve(null),
    enabled: !!path,
    staleTime: 50 * 60 * 1000,
  });
}

export async function fileToBase64(file: Blob): Promise<string> {
  const buf = await file.arrayBuffer();
  let binary = "";
  const bytes = new Uint8Array(buf);
  for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(binary);
}
