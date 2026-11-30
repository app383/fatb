import { tr } from "@/lib/i18n";
// Drop-in on-device replacements for the old cloud scans, with a live progress toast.
import { toast } from "sonner";
import { extractLocalText, scanCardPhoto, type OcrProgress } from "./localOcrParser";

import { parseLocalCard } from "./localCardOcr";
import { parseLocalReceipt } from "./localReceiptOcr";

async function withProgress(label: string, files: File[], onProgress?: OcrProgress): Promise<string> {
  const id = toast.loading(`${tr(label)} 0 %`);
  try {
    const texts: string[] = [];
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      if (!file) continue;
      texts.push(
        await extractLocalText(file, (p) => {
          const total = Math.round(((i + p / 100) / files.length) * 100);
          toast.loading(`${tr(label)} ${total} %`, { id });
          onProgress?.(total);
        })
      );
    }
    toast.dismiss(id);
    return texts.join("\n");
  } catch (e) {
    toast.dismiss(id);
    throw e;
  }
}

type In = { base64: string; mimeType: string } | File;

export async function scanWalletCardLocal({
  data,
  onProgress,
}: {
  data: { front?: File; back?: File; documentType?: string; lockType?: boolean };
  onProgress?: OcrProgress;
}) {
  const files = [data.front, data.back].filter((f): f is File => !!f);
  const photos: { front?: File; back?: File } = {};
  const texts: string[] = [];
  for (const [i, file] of files.entries()) {
    const result = await scanCardPhoto(file, (p) =>
      onProgress?.(Math.round(((i + p / 100) / files.length) * 100))
    );
    texts.push(result.text);
    if (file === data.front) photos.front = result.photo;
    else photos.back = result.photo;
  }
  const text = texts.join("\n");
  const locked = !!data.lockType && !!data.documentType;
  const c = parseLocalCard(text, locked && data.documentType === "ID_CARD");

  // Respect explicit ID_CARD selection if user opened "+ ID Card", otherwise use detected category
  // An explicit user choice always wins over OCR detection.
  const documentType = locked
    ? (data.documentType as string)
    : data.documentType === "ID_CARD" || c.category === "ID_CARD"
      ? "ID_CARD"
      : c.category === "MEMBERSHIP"
        ? data.documentType || "MEMBERSHIP_PASS"
        : c.category;

  const resolvedTitle =
    documentType === "ID_CARD"
      ? c.title && c.title !== "Adhésion / Pass"
        ? c.title
        : locked ? "Carte d'identité" : "New York State ID"
      : c.category === "MEMBERSHIP"
        ? ""
        : c.title;

  return {
    ok: true as const,
    photos,
    data: {
      title: resolvedTitle,
      documentType,
      holderName: c.holderName,
      memberId: c.memberId,
      groupNumber: c.groupNumber,
      rxBin: c.rxBin,
      planType: c.planName,
      copayInfo: "",
      expirationDate: c.expirationDate,
      notesSummary: [
        ["DOB", c.dateOfBirth],
        ["ISS", c.issueDate],
        ["Address", c.address],
        ["SEX", c.sex],
        ["HGT", c.height],
        ["EYES", c.eyeColor],
        ["DD", c.discriminator],
        ["RxPCN", c.rxPcn],
        ["Phone", c.phone],
      ]
        .filter(([, v]) => v)
        .map(([k, v]) => `${k}: ${v}`)
        .join("\n"),
    },
  };
}

export async function scanExpenseLocal(file: File, onProgress?: OcrProgress) {
  const text = await withProgress("Lecture du reçu…", [file], onProgress);
  if (!text.trim()) {
    return { ok: false as const, error: "Aucun texte lisible. Essayez une photo plus nette." };
  }
  const r = parseLocalReceipt(text, file.name);
  return {
    ok: true as const,
    data: r,
  };
}

export type { In };
