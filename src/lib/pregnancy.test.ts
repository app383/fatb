import { describe, expect, it } from "vitest";
import { dueDateFromTransfer, gestationalAgeLabel, gestationalWeek, parseLocalDate, toIsoDate, transferFromDueDate, daysRemaining } from "./pregnancy";

describe("pregnancy timeline (ported rules)", () => {
  const transfer = parseLocalDate("2026-11-18");

  it("due date is transfer + 266 - embryo age days (day-5 embryo → +261 days)", () => {
    expect(toIsoDate(dueDateFromTransfer(transfer, 5))).toBe("2027-08-06");
  });

  it("week = floor((days since transfer + 14 + embryo age) / 7) + 1", () => {
    // 2 days after a day-5 transfer: 2 + 14 + 5 = 21 days → week 4
    expect(gestationalWeek(transfer, 5, parseLocalDate("2026-11-20"))).toBe(4);
  });

  it("label shows the day after transfer, counting the transfer day as Jour 1", () => {
    expect(gestationalAgeLabel(transfer, parseLocalDate("2026-11-20"))).toBe("Jour 3");
    expect(gestationalAgeLabel(transfer, parseLocalDate("2026-11-15"))).toBe("Transfert dans 3 j");
  });

  it("choosing a due date infers the matching transfer date", () => {
    expect(toIsoDate(transferFromDueDate(parseLocalDate("2027-08-06"), 5))).toBe("2026-11-18");
  });

  it("days remaining never goes negative", () => {
    expect(daysRemaining(parseLocalDate("2026-01-01"), parseLocalDate("2026-11-20"))).toBe(0);
  });
});
