import { buildBookingMessage, formatSessionTime } from './booking-messages';

describe('formatSessionTime', () => {
  const instant = new Date('2026-07-15T17:00:00Z');

  it('formats the same instant in each recipient time zone', () => {
    expect(formatSessionTime(instant, 'America/Vancouver')).toBe('Wed, Jul 15, 10:00 a.m. PDT');
    expect(formatSessionTime(instant, 'Europe/Paris')).toBe('Wed, Jul 15, 7:00 p.m. GMT+2');
  });

  it('can land on a different calendar day depending on the zone', () => {
    const lateEvening = new Date('2026-07-15T23:30:00Z');
    expect(formatSessionTime(lateEvening, 'America/Vancouver')).toMatch(/^Wed, Jul 15, 4:30 p\.m\./);
    expect(formatSessionTime(lateEvening, 'Europe/Paris')).toMatch(/^Thu, Jul 16, 1:30 a\.m\./);
  });
});

describe('buildBookingMessage', () => {
  const startsAt = new Date('2026-12-16T14:00:00Z');

  it('builds the confirmation in the recipient zone', () => {
    expect(
      buildBookingMessage({
        type: 'BOOKING_CONFIRMED',
        counterpartName: 'Sophie Tremblay',
        startsAt,
        recipientTimeZone: 'America/Toronto',
      }),
    ).toBe('Your session with Sophie Tremblay on Wed, Dec 16, 9:00 a.m. EST is confirmed.');
  });

  it('builds the cancellation', () => {
    expect(
      buildBookingMessage({
        type: 'BOOKING_CANCELLED',
        counterpartName: 'Alice Martin',
        startsAt,
        recipientTimeZone: 'America/Toronto',
      }),
    ).toBe('Your session with Alice Martin on Wed, Dec 16, 9:00 a.m. EST has been cancelled.');
  });
});
