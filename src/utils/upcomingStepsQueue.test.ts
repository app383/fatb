import { describe, it, expect } from "vitest";
import { buildQueue, countdown, atNineAm, remainingBadge, type QueueStep } from "./upcomingStepsQueue";
import { setLang } from "@/lib/i18n";

const mk = (id: string, at: number): QueueStep => ({ id, title: id, subtitle: "", at, icon: "", source: "appointment" });
const steps = [mk("e", 50), mk("a", 10), mk("c", 30), mk("b", 20), mk("d", 40)];

describe("buildQueue", () => {
  it("shows the next 4 steps in date order", () => {
    expect(buildQueue(steps, new Set(), 0).map((s) => s.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("promotes the queue when step 1 has passed", () => {
    expect(buildQueue(steps, new Set(), 15).map((s) => s.id)).toEqual(["b", "c", "d", "e"]);
  });
  it("promotes the queue when step 1 is marked done", () => {
    expect(buildQueue(steps, new Set(["a"]), 0).map((s) => s.id)).toEqual(["b", "c", "d", "e"]);
  });
});

describe("countdown & default time", () => {
  it("splits into days/hours/min/sec", () => expect(countdown((86400 + 3600 + 61) * 1000)).toEqual({ days: 1, hours: 1, minutes: 1, seconds: 1 }));
  it("defaults milestones to 09:00", () => expect(new Date(atNineAm(new Date(2026, 0, 5, 18))).getHours()).toBe(9));
});

describe("remainingBadge", () => {
  it("shows days, then hours, then minutes", () => {
    expect(remainingBadge({ days: 10, hours: 3, minutes: 17 })).toBe("Dans 10 j");
    expect(remainingBadge({ days: 0, hours: 5, minutes: 12 })).toBe("Dans 5 h");
    expect(remainingBadge({ days: 0, hours: 0, minutes: 12 })).toBe("Dans 12 min");
  });
  it("follows the app language switch", () => {
    setLang("en");
    try {
      expect(remainingBadge({ days: 10, hours: 3, minutes: 17 })).toBe("In 10 d");
      expect(remainingBadge({ days: 0, hours: 5, minutes: 12 })).toBe("In 5 h");
    } finally { setLang("fr"); }
  });
});
