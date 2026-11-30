// Photo helpers for the weekly bump journal. Photos are compressed on the device, then stored
// in the shared (synced) journal so both partners see them.
export const BUMP_CATEGORY = "BUMP_WEEK";

export async function compressImage(file: File, maxWidth = 1200, quality = 0.85): Promise<Blob> {
  if (typeof window === "undefined") return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Compression impossible"))), "image/jpeg", quality));
}
