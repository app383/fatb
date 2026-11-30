// Free on-device smart search: accent-insensitive, multi-word, typo-tolerant scoring. No network, no AI model.
export type SearchKind = "note" | "contact" | "appointment" | "wallet" | "checklist" | "safety" | "week";
export interface SearchDoc { id: string; kind: SearchKind; title: string; body: string; to: string }
export interface SearchHit extends SearchDoc { score: number }

export const normalize = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9@.+ ]/g, " ").replace(/\s+/g, " ").trim();
const STOP = new Set(["le","la","les","un","une","des","de","du","et","ou","je","est","ce","que","qui","mon","ma","mes","pour","avec","the","a","an","is","my","of","to","and","can","i","what","how","peut","on","en","il","elle"]);

function close(word: string, token: string) {
  if (token.startsWith(word) || word.startsWith(token) && token.length >= 4) return true;
  const max = word.length >= 7 ? 2 : 1;
  if (word.length < 5 || Math.abs(word.length - token.length) > max) return false;
  let diff = 0, i = 0, j = 0;
  while (i < word.length && j < token.length) {
    if (word[i] === token[j]) { i++; j++; continue; }
    if (++diff > max) return false;
    if (word.length > token.length) i++; else if (token.length > word.length) j++; else { i++; j++; }
  }
  return diff + (word.length - i) + (token.length - j) <= max;
}

export function searchDocs(query: string, docs: SearchDoc[], limit = 30): SearchHit[] {
  const words = normalize(query).split(" ").filter(w => w && !STOP.has(w));
  if (!words.length) return [];
  const hits: SearchHit[] = [];
  for (const d of docs) {
    const title = normalize(d.title), body = normalize(d.body);
    const tTokens = title.split(" "), bTokens = body.split(" ");
    let score = 0, matched = 0;
    for (const w of words) {
      let s = 0;
      if (tTokens.some(t => t === w)) s = 5; else if (title.includes(w)) s = 4; else if (tTokens.some(t => close(w, t))) s = 3;
      else if (bTokens.some(t => t === w)) s = 2; else if (w.length >= 4 && body.includes(w)) s = 1.5; else if (bTokens.some(t => close(w, t))) s = 1;
      if (s) { matched++; score += s; }
    }
    if (matched && matched >= Math.ceil(words.length / 2)) hits.push({ ...d, score: score * (matched / words.length) });
  }
  return hits.sort((a, b) => b.score - a.score).slice(0, limit);
}
