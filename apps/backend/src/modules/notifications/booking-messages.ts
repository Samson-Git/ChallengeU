/** Pure message building for booking notifications: no framework, no I/O. */
import type { NotificationType } from '@challengeu/contracts';

/** e.g. "Wed, Dec 16, 9:00 a.m. EST", in the recipient's own time zone. */
export function formatSessionTime(instant: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
    .format(instant)
    .replace(/\s/g, ' '); // ICU may use narrow no-break spaces
}

const OUTCOME: Record<NotificationType, string> = {
  BOOKING_CONFIRMED: 'is confirmed',
  BOOKING_CANCELLED: 'has been cancelled',
};

/** "Your session with <the other person> on <time in the recipient's zone> is confirmed." */
export function buildBookingMessage(input: {
  type: NotificationType;
  counterpartName: string;
  startsAt: Date;
  recipientTimeZone: string;
}): string {
  const when = formatSessionTime(input.startsAt, input.recipientTimeZone);
  return `Your session with ${input.counterpartName} on ${when} ${OUTCOME[input.type]}.`;
}
