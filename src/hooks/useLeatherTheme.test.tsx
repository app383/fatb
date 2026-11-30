import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { LEATHER_THEMES, useLeatherTheme } from "./useLeatherTheme";

describe("shared leather selection", () => {
  it("broadcasts every selection to both mounted consumers and persists it", () => {
    const header = renderHook(() => useLeatherTheme());
    const navigation = renderHook(() => useLeatherTheme());
    let events = 0;
    const listener = () => { events++; };
    window.addEventListener("leather-theme-changed", listener);
    for (const theme of LEATHER_THEMES) {
      act(() => header.result.current.setTheme(theme.id));
      expect(header.result.current.theme.id).toBe(theme.id);
      expect(navigation.result.current.theme.id).toBe(theme.id);
      expect(localStorage.getItem("lovable_header_leather_theme_v1")).toBe(theme.id);
    }
    expect(events).toBe(10);
    window.removeEventListener("leather-theme-changed", listener);
    header.unmount();
    navigation.unmount();
  });
});