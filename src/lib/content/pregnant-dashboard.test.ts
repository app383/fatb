import { describe, expect, it } from "vitest";
import { DAILY_MEDICATIONS, isIvfArchivePin, PREGNANCY_CONFIRMATION, PREGNANCY_CONTACTS, PREGNANCY_TIMELINE, pregnancyTimelineKey, togglePregnancyTimelineTask } from "./pregnant-dashboard";

describe("confirmed pregnancy dashboard", () => {
  it("opens the archived IVF steps only with the requested 1998 PIN", () => {
    expect(isIvfArchivePin("1998")).toBe(true);
    expect(isIvfArchivePin("8888")).toBe(false);
    expect(isIvfArchivePin("199")).toBe(false);
    expect(isIvfArchivePin("19985")).toBe(false);
  });

  it("has exactly the three supplied daily shared medication checkmarks", () => {
    expect(DAILY_MEDICATIONS.map(entry => entry.id)).toEqual(["estrace-morning", "estrace-evening", "pio-nightly"]);
    expect(DAILY_MEDICATIONS[0]?.time.EN).toBe("8:00 AM");
    expect(DAILY_MEDICATIONS[1]?.time.EN).toBe("8:00 PM");
    expect(DAILY_MEDICATIONS[2]?.detail.EN).toContain("alternate left and right glute");
  });

  it("keeps the supplied confirmation, next appointment and due dates", () => {
    expect(PREGNANCY_CONFIRMATION.date).toBe("2026-11-27");
    expect(PREGNANCY_CONFIRMATION.nextAppointment).toBe("2026-12-01");
    expect(PREGNANCY_CONFIRMATION.equivalentLmp).toBe("2026-10-30");
    expect(PREGNANCY_TIMELINE.find(entry => entry.id === "delivery")?.date.EN).toContain("target Aug. 6");
  });

  it("contains all seven requested care contacts", () => {
    expect(PREGNANCY_CONTACTS.map(contact => contact.id)).toEqual(["rma", "progyny", "healthy-beginnings", "elmhurst", "maternity-program", "edgepark", "newborn-enrollment"]);
  });

  it("toggles one timeline badge without changing unrelated saved milestones", () => {
    const saved = ["baby:first-kick", pregnancyTimelineKey("beta-2")];
    expect(togglePregnancyTimelineTask(saved, "weeks-5-6")).toEqual([...saved, "pregnant-timeline:weeks-5-6"]);
    expect(togglePregnancyTimelineTask(saved, "beta-2")).toEqual(["baby:first-kick"]);
  });
});
