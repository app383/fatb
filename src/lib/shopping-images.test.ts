import { describe, expect, it, vi } from "vitest";
import { isUsableImage, resolveShoppingImage } from "./shopping-images";

describe("shopping product images", () => {
  it("rejects every existing stock fallback so saved items can be repaired", () => {
    for (const photo of ["1523474253046-8cd2748b5fd2", "1522771930-78848d9293e8", "1519389950473-47ba0277781c", "1515488042361-ee00e0ddd4e4"]) {
      expect(isUsableImage(`https://images.unsplash.com/photo-${photo}?w=400`)).toBe(false);
    }
  });
  it("waits for the real product image before resolving a quick save", async () => {
    let finish: ((value: { title: string; image: string; price: string }) => void) | undefined;
    const fetch = vi.fn(() => new Promise<{ title: string; image: string; price: string }>(resolve => { finish = resolve; }));
    let saved = false;
    const pending = resolveShoppingImage({ title: "", image: "", price: "" }, "https://amazon.com/dp/B0H8CSQ468", true, fetch).then(result => { saved = true; return result; });
    await Promise.resolve();
    expect(saved).toBe(false);
    if (!finish) throw new Error("Preview was not requested");
    finish({ title: "Coat", image: "https://m.media-amazon.com/images/I/71SyBjxDxUL.jpg", price: "$36.97" });
    expect(await pending).toEqual({ title: "Coat", image: "https://m.media-amazon.com/images/I/71SyBjxDxUL.jpg", price: "$36.97" });
  });
  it("preserves a manually chosen photo and values", async () => {
    const fetch = vi.fn();
    const draft = { title: "My coat", image: "data:image/jpeg;base64,abc", price: "$40" };
    expect(await resolveShoppingImage(draft, "https://amazon.com", true, fetch)).toEqual(draft);
    expect(fetch).not.toHaveBeenCalled();
  });
  it("saves offline without a fake photo or network request", async () => {
    const fetch = vi.fn();
    const result = await resolveShoppingImage({ title: "Coat", image: "https://images.unsplash.com/photo-1523474253046-8cd2748b5fd2?w=400", price: "" }, "https://amazon.com", false, fetch);
    expect(result.image).toBe("");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("handles a blocked store without saving a stock image", async () => {
    const result = await resolveShoppingImage({ title: "Coat", image: "", price: "" }, "https://amazon.com", true, async () => { throw new Error("Blocked"); });
    expect(result).toEqual({ title: "Coat", image: "", price: "" });
  });
});