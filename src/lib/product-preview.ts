// Pure HTML parsing for product link previews (og/twitter meta, JSON-LD, Amazon image).
const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").trim();

function meta(html: string, keys: string[]): string {
  for (const k of keys) {
    const a = new RegExp(`<meta[^>]+(?:property|name)=["']${k}["'][^>]*content=(?:"([^"]+)"|'([^']+)')`, "i").exec(html);
    const b = new RegExp(`<meta[^>]+content=(?:"([^"]+)"|'([^']+)')[^>]*(?:property|name)=["']${k}["']`, "i").exec(html);
    const v = a?.[1] ?? a?.[2] ?? b?.[1] ?? b?.[2];
    if (v) return decode(v);
  }
  return "";
}

export function parseProductHtml(html: string, pageUrl: string): { title: string; image: string; price: string } {
  let title = meta(html, ["og:title", "twitter:title"]);
  let image = meta(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
  if (!image || /amazon|media-amazon/i.test(image)) {
    const hires = /data-old-hires=["']([^"']+)["']/i.exec(html) ?? /"hiRes":"(https:[^"]+)"/.exec(html) ?? /id=["']landingImage["'][^>]*src=["']([^"']+)["']/i.exec(html);
    if (hires?.[1]) image = decode(hires[1]);
  }
  if (!image || !title) {
    for (const m of html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
      try {
        const nodes = ([] as unknown[]).concat(JSON.parse(m[1] ?? ""));
        for (const n of nodes as Record<string, unknown>[]) {
          const list = (n["@graph"] as Record<string, unknown>[] | undefined) ?? [n];
          for (const p of list) {
            if (!String(p["@type"] ?? "").includes("Product")) continue;
            if (!title && typeof p["name"] === "string") title = decode(p["name"]);
            const img = p["image"];
            const first = Array.isArray(img) ? img[0] : img;
            const src = typeof first === "string" ? first : (first as { url?: string } | undefined)?.url;
            if (!image && src) image = src;
          }
        }
      } catch { /* ignore bad JSON-LD */ }
    }
  }
  let price = "";
  const pay = /apex-pricetopay-accessibility-label["'][^>]*>\s*([^<\s][^<]*?\d)(?:\s+with[^<]*)?\s*</.exec(html) ?? /priceToPay[^"']*["'][^>]*>(?:<span class=["']a-offscreen["']>\s*<\/span>)?<span aria-hidden=["']true["']><span class=["']a-price-symbol["']>([^<]+)<\/span><span class=["']a-price-whole["']>([0-9,.]+)<span class=["']a-price-decimal["']>([.,])<\/span><\/span><span class=["']a-price-fraction["']>(\d+)/.exec(html);
  if (pay) price = pay[2] ? `${pay[1]}${pay[2]}${pay[3]}${pay[4]}` : decode(pay[1] ?? "");
  if (!price) { const m = /data-a-size=["'](?:xl|l|b|base_plus|large|medium_plus)["'][^>]*><span class=["']a-offscreen["']>([^<]+)</.exec(html); if (m?.[1]) price = decode(m[1]); }
  const amt = price ? "" : meta(html, ["product:price:amount", "og:price:amount"]);
  if (amt) { const cur = meta(html, ["product:price:currency", "og:price:currency"]); price = `${amt}${cur ? " " + cur : ""}`; }
  if (!price) { const m = /"offers"\s*:\s*\{[^}]*?"price"\s*:\s*"?([0-9.,]+)"?[^}]*?(?:"priceCurrency"\s*:\s*"([A-Z]{3})")?/.exec(html) ?? /"price"\s*:\s*"?([0-9]+[.,][0-9]{2})"?\s*,\s*"priceCurrency"\s*:\s*"([A-Z]{3})"/.exec(html); if (m?.[1]) price = `${m[1]}${m[2] ? " " + m[2] : ""}`; }
  if (!price) { const m = /class=["']a-offscreen["']>\s*([^<]{1,20}\d[^<]{0,10})</.exec(html); if (m?.[1]) price = decode(m[1]); }
  if (!title) title = decode(/<title[^>]*>([^<]*)<\/title>/i.exec(html)?.[1] ?? "");
  title = title.replace(/^Amazon\.[a-z.]+\s*:\s*/i, "").replace(/\s*[|:–-]\s*(Amazon|Target|Walmart|Etsy)[^|]*$/i, "").slice(0, 140);
  if (image) { try { image = new URL(image, pageUrl).href; } catch { image = ""; } }
  return { title, image: /^https:\/\//.test(image) ? image : "", price: price.slice(0, 24) };
}
