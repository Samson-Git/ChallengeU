/** Display helpers: instants are always shown in the viewer's time zone (rule 9). */
import { format, parseISO } from 'date-fns';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

/** e.g. "Wed, Dec 16, 9:00 AM". */
export const formatDateTime = (iso: string, timeZone: string): string =>
  formatInTimeZone(iso, timeZone, 'EEE, MMM d, h:mm a');

/** e.g. "9:00 AM". */
export const formatTime = (iso: string, timeZone: string): string => formatInTimeZone(iso, timeZone, 'h:mm a');

/** A 'YYYY-MM-DD' date as "Mon, Mar 8". */
export const formatDayLabel = (date: string): string => format(parseISO(date), 'EEE, MMM d');

/** The calendar date ('YYYY-MM-DD') of an instant in `timeZone`: used to group items by day. */
export const dayKey = (iso: string, timeZone: string): string => formatInTimeZone(iso, timeZone, 'yyyy-MM-dd');

/** A wall-clock date + time in `timeZone`, as a UTC ISO instant (what the API expects). */
export const zonedToUtcIso = (date: string, time: string, timeZone: string): string =>
  fromZonedTime(`${date}T${time}:00`, timeZone).toISOString();
