const PLACEHOLDER_IMAGES = [
  "photo-1523474253046-8cd2748b5fd2",
  "photo-1522771930-78848d9293e8",
  "photo-1519389950473-47ba0277781c",
  "photo-1515488042361-ee00e0ddd4e4",
  "photo-1607082348824-0a96f2a4b9da",
  "social-share",
  "og-image-default",
];

export function isUsableImage(src?: string | null, itemUrl?: string): boolean {
  const image = src?.trim() ?? "";
  if (!image || image === itemUrl?.trim()) return false;
  if (image.startsWith("data:image/")) return true;
  return /^https?:\/\//i.test(image) && !PLACEHOLDER_IMAGES.some(value => image.includes(value));
}

type ImageDraft = { title: string; image: string; price: string };

export async function resolveShoppingImage<T extends ImageDraft>(
  draft: T,
  url: string,
  online: boolean,
  fetchPreview: (url: string) => Promise<ImageDraft>,
): Promise<T> {
  const cleanDraft = { ...draft, image: isUsableImage(draft.image, url) ? draft.image.trim() : "" };
  if (cleanDraft.image || !online) return cleanDraft;
  try {
    const result = await fetchPreview(url);
    return {
      ...cleanDraft,
      title: draft.title.trim() || result.title.trim(),
      image: isUsableImage(result.image, url) ? result.image.trim() : "",
      price: draft.price.trim() || result.price.trim(),
    };
  } catch {
    return cleanDraft;
  }
}