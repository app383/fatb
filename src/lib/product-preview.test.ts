import { describe, expect, it } from "vitest";
import { parseProductHtml } from "./product-preview";

describe("parseProductHtml", () => {
  it("reads og title and image", () => {
    const r = parseProductHtml(`<meta property="og:title" content="Poussette &amp; nacelle"><meta content="/img/p.jpg" property="og:image">`, "https://shop.example.com/p/1");
    expect(r).toMatchObject({ title: "Poussette & nacelle", image: "https://shop.example.com/img/p.jpg" });
  });
  it("falls back to JSON-LD product", () => {
    const r = parseProductHtml(`<title>x</title><script type="application/ld+json">{"@type":"Product","name":"Body bébé","image":["https://cdn.x.com/a.jpg"]}</script>`, "https://x.com");
    expect(r).toMatchObject({ title: "Body bébé", image: "https://cdn.x.com/a.jpg" });
  });
});

describe("product prices", () => {
  it("reads Amazon price to pay, not unit price", () => {
    const html = `<span class="aok-offscreen apex-pricetopay-accessibility-label"> $11.30 with 43 percent savings </span><span class="aok-offscreen">$1.88 per count</span>`;
    expect(parseProductHtml(html, "https://www.amazon.com/dp/X").price).toBe("$11.30");
  });
  it("reads og price meta", () => {
    const html = `<meta property="product:price:amount" content="29.99"><meta property="product:price:currency" content="EUR">`;
    expect(parseProductHtml(html, "https://x.fr/p").price).toBe("29.99 EUR");
  });
});
