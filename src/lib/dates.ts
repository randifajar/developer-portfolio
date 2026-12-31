/**
 * Date presentation for employment and education records.
 *
 * Moved here from the v2 Work Experience section, which V3 P5 removed, so the
 * career chapters and the mode pages share one formatter. Exact dates are a
 * Confirmed decision (DEC-020) and FAC-EXP-001 requires them shown; this
 * abbreviates presentation without hiding the underlying precision.
 *
 * Stored dates are month precision with the day set to the first, so only the
 * year and month are ever read.
 */

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/** "2024-07-01" → "Jul 2024". An unparseable value is returned unchanged. */
export function formatMonthYear(isoDate: string): string {
  const [year, month] = isoDate.split("-");
  const name = month ? MONTH_NAMES[Number(month) - 1] : undefined;

  return year && name ? `${name} ${year}` : isoDate;
}

/** The dates of one role, as its record stores them. */
interface RoleSpan {
  readonly startDate: string;
  readonly endDate?: string;
  readonly isCurrent: boolean;
}

/** A role's span: "Jul 2024 – Oct 2024", or "Aug 2026 – Present" while current. */
export function formatRoleDates(role: RoleSpan): string {
  const end = role.isCurrent ? "Present" : formatMonthYear(role.endDate ?? "");

  return `${formatMonthYear(role.startDate)} – ${end}`;
}

/** "2024-07-01" → its month, counted from year 0. NaN when unparseable, which spans no month. */
function monthNumber(isoDate: string): number {
  const [year, month] = isoDate.split("-").map(Number);

  return year && month ? year * 12 + month - 1 : NaN;
}

/**
 * Whole years spent in `roles`, for statements like "2+ years" (DEC-104).
 *
 * Each month with a role counts once, when it is over. So the count stands
 * still after the last role has ended, a gap between roles adds nothing, and
 * two roles in one month are one month. Counts completed years only, so it
 * never rounds up a claim.
 */
export function completedYearsInRoles(roles: readonly RoleSpan[], now: Date = new Date()): number {
  const lastFullMonth = now.getFullYear() * 12 + now.getMonth() - 1;
  const months = new Set<number>();

  for (const { startDate, endDate, isCurrent } of roles) {
    const end = isCurrent ? lastFullMonth : Math.min(monthNumber(endDate ?? ""), lastFullMonth);

    for (let month = monthNumber(startDate); month <= end; month += 1) {
      months.add(month);
    }
  }

  return Math.floor(months.size / 12);
}

const LONG_MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;

/** "2026-08-01" → "August 2026", for running text. An unparseable value is returned unchanged. */
export function formatMonthYearLong(isoDate: string): string {
  const [year, month] = isoDate.split("-");
  const name = month ? LONG_MONTH_NAMES[Number(month) - 1] : undefined;

  return year && name ? `${name} ${year}` : isoDate;
}
