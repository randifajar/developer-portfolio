import { describe, expect, it } from "vitest";
import { completedYearsInRoles, formatMonthYear, formatRoleDates } from "@/lib/dates";
import { countInWords, countedNoun } from "@/lib/numbers";

describe("formatMonthYear (DEC-020)", () => {
  it("shows month and year, never the stored day", () => {
    expect(formatMonthYear("2024-07-01")).toBe("Jul 2024");
    expect(formatMonthYear("2026-12-01")).toBe("Dec 2026");
  });

  it("returns an unparseable value unchanged rather than inventing a date", () => {
    expect(formatMonthYear("2024")).toBe("2024");
    expect(formatMonthYear("2024-13-01")).toBe("2024-13-01");
  });
});

describe("formatRoleDates", () => {
  it("spans a finished role with an en dash", () => {
    expect(
      formatRoleDates({ startDate: "2024-07-01", endDate: "2024-10-01", isCurrent: false }),
    ).toBe("Jul 2024 – Oct 2024");
  });

  it("ends a current role at Present, whatever end date is stored", () => {
    expect(formatRoleDates({ startDate: "2026-08-01", isCurrent: true })).toBe(
      "Aug 2026 – Present",
    );
  });
});

describe("completedYearsInRoles (DEC-104)", () => {
  const ended = (startDate: string, endDate: string) => ({ startDate, endDate, isCurrent: false });
  const current = (startDate: string) => ({ startDate, isCurrent: true });

  it("counts completed years only, never rounding up a claim", () => {
    const roles = [current("2024-07-01")];

    // June 2026 is the 24th month, and it counts once it is over.
    expect(completedYearsInRoles(roles, new Date(2026, 5, 30))).toBe(1);
    expect(completedYearsInRoles(roles, new Date(2026, 6, 1))).toBe(2);
  });

  it("stands still once the last role has ended", () => {
    const roles = [ended("2024-07-01", "2024-10-01"), ended("2024-11-01", "2026-11-01")];

    expect(completedYearsInRoles(roles, new Date(2027, 0, 1))).toBe(2);
    expect(completedYearsInRoles(roles, new Date(2027, 6, 1))).toBe(2);
    expect(completedYearsInRoles(roles, new Date(2040, 0, 1))).toBe(2);
  });

  it("leaves out a gap between roles", () => {
    const now = new Date(2026, 0, 1);
    const secondHalf = ended("2025-01-01", "2025-06-01");

    expect(completedYearsInRoles([ended("2024-01-01", "2024-06-01"), secondHalf], now)).toBe(1);
    expect(completedYearsInRoles([ended("2024-01-01", "2024-05-01"), secondHalf], now)).toBe(0);
  });

  it("counts a month with two roles once", () => {
    // Eight months and seven, four of them shared: eleven in all.
    const roles = [ended("2024-01-01", "2024-08-01"), ended("2024-05-01", "2024-11-01")];

    expect(completedYearsInRoles(roles, new Date(2026, 0, 1))).toBe(0);
  });

  it("counts an ended role's last month once that month is over", () => {
    const roles = [ended("2024-01-01", "2024-12-01")];

    expect(completedYearsInRoles(roles, new Date(2024, 11, 31))).toBe(0);
    expect(completedYearsInRoles(roles, new Date(2025, 0, 1))).toBe(1);
  });

  it("counts nothing without a role, or for one that has not started", () => {
    const now = new Date(2026, 10, 20);

    expect(completedYearsInRoles([], now)).toBe(0);
    expect(completedYearsInRoles([current("2030-01-01")], now)).toBe(0);
  });
});

describe("counts in headings", () => {
  it("spells small counts and keeps larger ones as digits", () => {
    expect(countInWords(3)).toBe("three");
    expect(countInWords(9)).toBe("nine");
    expect(countInWords(12)).toBe("12");
  });

  it("agrees the noun with the count", () => {
    expect(countedNoun(3, "chapter")).toBe("Three chapters");
    expect(countedNoun(1, "chapter")).toBe("One chapter");
    expect(countedNoun(2, "discipline")).toBe("Two disciplines");
  });
});
