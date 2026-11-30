import { describe, expect, it } from "vitest";
import { isAllowedEmail } from "./allowlist";

describe("email allowlist", () => {
  it("accepts bala1fatou@gmail.com", () => expect(isAllowedEmail("bala1fatou@gmail.com")).toBe(true));
  it("accepts 410bala@gmail.com", () => expect(isAllowedEmail("410bala@gmail.com")).toBe(true));
  it("accepts app@balatec.com", () => expect(isAllowedEmail("app@balatec.com")).toBe(true));
  it("ignores case and surrounding spaces", () => expect(isAllowedEmail("  App@Balatec.COM ")).toBe(true));
  it("rejects any other email", () => expect(isAllowedEmail("someone@gmail.com")).toBe(false));
  it("rejects look-alike addresses", () => expect(isAllowedEmail("app@balatec.com.evil.io")).toBe(false));
  it("rejects a missing email", () => expect(isAllowedEmail(undefined)).toBe(false));
});
