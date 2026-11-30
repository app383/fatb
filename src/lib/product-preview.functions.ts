import { createServerFn } from "@tanstack/react-start";
import { requireAllowedUser } from "@/lib/allowed-user-middleware";
import { parseProductHtml } from "@/lib/product-preview";

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Linux; Android 15; Pixel 9 Pro XL) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8",
  "Accept-Language": "en-US,en;q=0.9,fr-FR;q=0.8,fr;q=0.7",
  "Upgrade-Insecure-Requests": "1",
};

const BOT_HEADERS = {
  "User-Agent": "Twitterbot/1.0",
  Accept: "text/html,application/xhtml+xml",
  "Accept-Language": "en-US,en;q=0.9,fr-FR;q=0.8,fr;q=0.7",
};

async function fetchPageHtml(url: string, headers: Record<string, string>) {
  const res = await fetch(url, {
    redirect: "follow",
    headers,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const html = (await res.text()).slice(0, 2_500_000);
  return { html, finalUrl: res.url || url };
}

export const fetchProductPreview = createServerFn({ method: "POST" })
  .middleware([requireAllowedUser])
  .inputValidator((input: { url: string }) => {
    const raw = String(input.url);
    const found = /https?:\/\/[^\s"'<>]+/i.exec(raw)?.[0] ?? raw.trim();
    const u = new URL(/^https?:/i.test(found) ? found : `https://${found}`);
    if (!/^https?:$/.test(u.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.)/.test(u.hostname)) {
      throw new Error("Lien invalide");
    }
    return { url: u.href };
  })
  .handler(async ({ data }) => {
    const isBotCheck = (t?: string) =>
      !t || /^(amazon(\.[a-z.]+)?|robot check|captcha|access denied|page not found)$/i.test(t.trim());
    const isAmazon = /(^|\.)(amazon\.[a-z.]+|a\.co|amzn\.[a-z]+)$/i.test(new URL(data.url).hostname);
    const order = isAmazon ? [BOT_HEADERS, BROWSER_HEADERS] : [BROWSER_HEADERS, BOT_HEADERS];
    let best = { title: "", image: "", price: "" };
    for (const headers of order) {
      try {
        const page = await fetchPageHtml(data.url, headers);
        const parsed = page ? parseProductHtml(page.html, page.finalUrl) : null;
        if (!parsed) continue;
        best = {
          title: best.title || (isBotCheck(parsed.title) ? "" : parsed.title || ""),
          image: best.image || parsed.image || "",
          price: best.price || parsed.price || "",
        };
        if (best.image && best.title) break;
      } catch {
        /* try next */
      }
    }
    return { ...best, url: data.url };
  });
