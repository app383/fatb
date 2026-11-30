import { describe, expect, it } from "vitest";
import {
  isCacheableNavigation,
  mustDisableOffline,
  NAVIGATION_TIMEOUT_SECONDS,
  OFFLINE_ROUTES,
} from "./pwa-policy";

const allowed = (hostname: string, search = "") =>
  !mustDisableOffline({ hostname, search, production: true, framed: false });
describe("offline shell safety", () => {
  it("permits both published hosts and all requested pages", () => {
    expect(allowed("maman-bebe-bloom-guide.vercel.app")).toBe(true);
    expect(allowed("maman-bebe-bloom-guide.lovable.app")).toBe(true);
    for (const page of ["/", "/today", "/journal", "/wallet", "/expenses", "/settings"])
      expect(OFFLINE_ROUTES).toContain(page);
  });
  it("never registers in dev, frames, main, draft or commit previews", () => {
    for (const host of [
      "id-preview--123.lovable.app",
      "ID-PREVIEW-6--123.LOVABLE.APP",
      "id-preview-abc123--123.gpt-eng.com",
      "preview-v2--myapp.team.lovable.app",
      "project--123-dev.gptengineer.run",
      "live--ce3434fb-a35f-417a-b6c9-d0ad1e44c0f6.team.lovable.app",
      "foo.lovableproject.com",
      "foo.lovableproject-dev.com",
      "beta.lovable.dev",
    ])
      expect(allowed(host)).toBe(false);
    expect(
      mustDisableOffline({ production: false, framed: false, hostname: "localhost", search: "" }),
    ).toBe(true);
    expect(
      mustDisableOffline({
        production: true,
        framed: true,
        hostname: "app.example.com",
        search: "",
      }),
    ).toBe(true);
  });
  it("supports the sw=off kill switch without blocking custom published domains", () => {
    expect(allowed("preview-v2--shop.example.com")).toBe(true);
    expect(allowed("app.example.com", "?sw=off")).toBe(false);
  });
  it("excludes OAuth callbacks and API requests including external auth", () => {
    const origin = "https://maman-bebe-bloom-guide.vercel.app";
    for (const path of [
      "/~oauth",
      "/~oauth/callback",
      "/auth?code=private",
      "/auth/callback",
      "/api/public/profile",
      "/join/private-code",
    ])
      expect(isCacheableNavigation(new URL(path, origin), origin)).toBe(false);
    expect(isCacheableNavigation(new URL("https://auth.example.com/auth/v1/user"), origin)).toBe(
      false,
    );
    expect(isCacheableNavigation(new URL("/today", origin), origin)).toBe(true);
  });
  it("limits navigation waiting to the requested 2.5 seconds", () => {
    expect(NAVIGATION_TIMEOUT_SECONDS).toBe(2.5);
  });
});
