/**
 * Calendar weeks (Monday to Sunday) in a given IANA time zone.
 * Dates are 'YYYY-MM-DD' strings; instants are UTC ISO strings. All zone math goes through
 * date-fns-tz (never manual offsets), so DST weeks come out right (167h or 169h long).
 */
import { addDays, format, parseISO } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

const DATE_FORMAT = 'yyyy-MM-dd';

/** Calendar arithmetic on a 'YYYY-MM-DD' date (no time, no zone involved). */
export const addDaysToDate = (date: string, days: number): string =>
  format(addDays(parseISO(date), days), DATE_FORMAT);

/** Monday of the current week, as seen in `timeZone`. */
export function getCurrentWeekStart(timeZone: string, now: Date = new Date()): string {
  const today = formatInTimeZone(now, timeZone, DATE_FORMAT);
  const isoWeekday = Number(formatInTimeZone(now, timeZone, 'i')); // 1 = Monday … 7 = Sunday
  return addDaysToDate(today, 1 - isoWeekday);
}

export const shiftWeek = (weekStart: string, weeks: number): string => addDaysToDate(weekStart, 7 * weeks);

/** The 7 dates of the week, Monday first. */
export const weekDays = (weekStart: string): string[] =>
  Array.from({ length: 7 }, (_, i) => addDaysToDate(weekStart, i));

/** [Monday 00:00, next Monday 00:00) in `timeZone`, as UTC ISO instants (for ?from&to). */
export function getWeekRange(weekStart: string, timeZone: string): { from: string; to: string } {
  return {
    from: fromZonedTime(`${weekStart}T00:00:00`, timeZone).toISOString(),
    to: fromZonedTime(`${shiftWeek(weekStart, 1)}T00:00:00`, timeZone).toISOString(),
  };
}

/** e.g. "Mar 8 – Mar 14, 2027". */
export function formatWeekLabel(weekStart: string): string {
  const start = parseISO(weekStart);
  const end = parseISO(addDaysToDate(weekStart, 6));
  return `${format(start, 'MMM d')} – ${format(end, 'MMM d, yyyy')}`;
}
