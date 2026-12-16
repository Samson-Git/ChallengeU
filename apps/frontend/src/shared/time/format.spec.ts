import {
  dayKey,
  formatDateTime,
  formatDayLabel,
  formatShortDate,
  formatTime,
  formatTimeRange,
  minutesBetween,
  zonedToUtcIso,
} from './format';

describe('formatting in the viewer time zone', () => {
  const instant = '2027-07-15T17:00:00.000Z';

  it('formats the same instant differently in Vancouver and Paris', () => {
    expect(formatTime(instant, 'America/Vancouver')).toBe('10:00 AM');
    expect(formatTime(instant, 'Europe/Paris')).toBe('7:00 PM');
    expect(formatDateTime(instant, 'America/Vancouver')).toBe('Thu, Jul 15, 10:00 AM');
    expect(formatDateTime(instant, 'Europe/Paris')).toBe('Thu, Jul 15, 7:00 PM');
  });

  it('groups an instant under the calendar day of the zone', () => {
    const lateEvening = '2027-07-15T23:30:00.000Z';
    expect(dayKey(lateEvening, 'America/Vancouver')).toBe('2027-07-15');
    expect(dayKey(lateEvening, 'Europe/Paris')).toBe('2027-07-16');
  });

  it('converts a wall-clock time in a zone to a UTC instant', () => {
    expect(zonedToUtcIso('2027-01-14', '09:00', 'America/Toronto')).toBe('2027-01-14T14:00:00.000Z');
    expect(zonedToUtcIso('2027-07-15', '09:00', 'Europe/Paris')).toBe('2027-07-15T07:00:00.000Z');
  });

  it('labels a date', () => {
    expect(formatDayLabel('2027-03-08')).toBe('Mon, Mar 8');
  });

  it('formats a slot range and date in 24-hour time, per zone', () => {
    const start = '2027-07-15T17:00:00.000Z';
    const end = '2027-07-15T17:30:00.000Z';
    expect(formatTimeRange(start, end, 'America/Vancouver')).toBe('10:00–10:30');
    expect(formatTimeRange(start, end, 'Europe/Paris')).toBe('19:00–19:30');
    expect(formatShortDate(start, 'Europe/Paris')).toBe('Thu Jul 15');
    expect(minutesBetween(start, end)).toBe(30);
  });
});
