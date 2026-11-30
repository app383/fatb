import { describe, it, expect } from "vitest";
import type { Row } from "@/lib/db";
import { appointmentsWithin48Hours, measurementPatch, toolReminders, DEFAULT_REMINDERS, reminderKey, deliveredKey } from "./pregnancy-tools";
import { pregnancySummaryLines, type PregnancySummary } from "./pregnancy-summary";

const now = Date.parse("2026-11-24T08:34:00Z");
function appointment(id: string, hours: number, completed = false): Row<"appointments"> {
  return { id, title: id, scheduled_at: new Date(now + hours * 3600000).toISOString(), is_completed: completed, category: "", created_at: "", doctor_name: "", location: "", notes: "", updated_at: "", user_id: "owner", week_suggested: 0 };
}
describe("additive pregnancy tools", () => {
  it("includes appointments exactly 48 hours away and excludes later, past and completed ones", () => {
    expect(appointmentsWithin48Hours([appointment("late", 48.01), appointment("edge", 48), appointment("soon", 1), appointment("past", -1), appointment("done", 2, true)], now).map(row => row.id)).toEqual(["soon", "edge"]);
  });
  it("only updates supplied measurements, preserving every other journal field", () => {
    const journal = { weight_kg: 60, blood_pressure: "118/76", notes: "Manual note", mood: "Calme", symptoms: "Fatigue", water_glasses: 4 };
    expect({ ...journal, ...measurementPatch("63.4", "", "") }).toEqual({ ...journal, weight_kg: 63.4 });
    expect(measurementPatch("", "120", "80")).toEqual({ blood_pressure: "120/80" });
  });
  it("rejects incomplete or impossible measurements rather than saving invalid data", () => {
    expect(() => measurementPatch("", "120", "")).toThrow();
    expect(() => measurementPatch("", "70", "90")).toThrow();
    expect(() => measurementPatch("NaN", "", "")).toThrow();
    expect(() => measurementPatch("", "", "")).toThrow();
  });
  it("disables weekly/refill reminders by default and honors appointment opt-out", () => {
    expect(DEFAULT_REMINDERS.weekly).toBe(false); expect(DEFAULT_REMINDERS.refill).toBe(false); expect(DEFAULT_REMINDERS.browser).toBe(false);
    expect(toolReminders({ appointments: [appointment("soon", 1)], transfer: new Date("2026-11-18T12:00:00Z"), embryoAge: 5, due: new Date("2027-08-06T12:00:00Z"), refill: null, preferences: { ...DEFAULT_REMINDERS, appointments: false }, lang: "en", now })).toEqual([]);
  });
  it("keeps reminder preferences and alert history separate between accounts and spaces", () => {
    expect(reminderKey("fatou")).not.toBe(reminderKey("bala"));
    expect(deliveredKey("fatou", "one")).not.toBe(deliveredKey("fatou", "two"));
  });
  it("uses saved IVF renewal dates only when valid and respects its enabled flag", () => {
    const input = { appointments: [], transfer: new Date("2026-11-18T12:00:00Z"), embryoAge: 5, due: new Date("2027-08-06T12:00:00Z"), preferences: { ...DEFAULT_REMINDERS, refill: true }, lang: "en" as const, now };
    expect(toolReminders({ ...input, refill: { refill_enabled: true, refill_date: "2026-11-25", refill_note: "Pharmacy" } }).map(row => row.path)).toEqual(["/pregnant"]);
    expect(toolReminders({ ...input, refill: { refill_enabled: false, refill_date: "2026-11-25", refill_note: "" } })).toEqual([]);
    expect(toolReminders({ ...input, refill: { refill_enabled: true, refill_date: "2026-02-31", refill_note: "" } })).toEqual([]);
    expect(toolReminders({ ...input, refill: { refill_enabled: true, refill_date: "22 nov. 2026", refill_note: "" } })).toEqual([]);
  });
  it("exports pregnancy dates, actual bag progress, future appointments and contacts without wallet records", () => {
    const summary: PregnancySummary = { name: "Fatou", partner: "Bala", week: 4, due: "2027-08-06", transfer: "2026-11-18", days: 255, generatedAt: new Date(now).toISOString(), appointments: [appointment("Clinic visit", 24), appointment("Past visit", -1)], logs: [], ivf: null, contacts: [], checklist: [{ id: "bag", category: "BAG_MAMAN", title: "Documents", is_checked: true, is_custom: false, order_index: 0, created_at: "", updated_at: "", user_id: "owner" }] };
    const lines = pregnancySummaryLines(summary, "en").join("\n");
    expect(lines).toContain("2027-08-06"); expect(lines).toContain("1/1 items ready"); expect(lines).toContain("Clinic visit"); expect(lines).not.toContain("Past visit");
  });
});