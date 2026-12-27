import { formatRoleDates } from "@/lib/dates";

/**
 * The dates of a role or a course, held together: "Aug 2026 – Nov 2026".
 *
 * A browser may break a line at any space, so dates at the end of a line came
 * apart, with "Aug" on one line and "2026 – Nov 2026" on the next. An inline
 * block moves to the next line as one piece, and can still wrap in a column too
 * narrow to hold it, where dates that never wrap would stick out.
 */
interface RoleDatesProps {
  readonly role: Parameters<typeof formatRoleDates>[0];
}

export function RoleDates({ role }: RoleDatesProps) {
  return <span className="inline-block">{formatRoleDates(role)}</span>;
}
