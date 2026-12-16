import { getCurrentWeekStart, getWeekRange, shiftWeek, weekDays } from './week';

const hoursBetween = ({ from, to }: { from: string; to: string }) => (Date.parse(to) - Date.parse(from)) / 3_600_000;

describe('getWeekRange', () => {
  it('a regular week lasts 168h', () => {
    expect(hoursBetween(getWeekRange('2027-01-11', 'America/Toronto'))).toBe(168);
  });

  it('the America/Toronto week of 2027-03-08 lasts 167h (DST starts on Sunday March 14)', () => {
    const range = getWeekRange('2027-03-08', 'America/Toronto');
    expect(range).toEqual({ from: '2027-03-08T05:00:00.000Z', to: '2027-03-15T04:00:00.000Z' });
    expect(hoursBetween(range)).toBe(167);
  });

  it('the Europe/Paris week of 2027-03-22 lasts 167h (DST starts on Sunday March 28)', () => {
    const range = getWeekRange('2027-03-22', 'Europe/Paris');
    expect(range).toEqual({ from: '2027-03-21T23:00:00.000Z', to: '2027-03-28T22:00:00.000Z' });
    expect(hoursBetween(range)).toBe(167);
  });
});

describe('getCurrentWeekStart', () => {
  it('returns the Monday of the week in the given zone', () => {
    expect(getCurrentWeekStart('America/Toronto', new Date('2027-01-13T15:00:00Z'))).toBe('2027-01-11');
  });

  it('depends on the zone around midnight: Sunday night in Vancouver is already Monday in Paris', () => {
    const sundayEveningVancouver = new Date('2027-01-18T03:00:00Z'); // Sun 7 p.m. Vancouver, Mon 4 a.m. Paris
    expect(getCurrentWeekStart('America/Vancouver', sundayEveningVancouver)).toBe('2027-01-11');
    expect(getCurrentWeekStart('Europe/Paris', sundayEveningVancouver)).toBe('2027-01-18');
  });
});

describe('shiftWeek / weekDays', () => {
  it('moves by whole weeks across month and year boundaries', () => {
    expect(shiftWeek('2026-12-28', 1)).toBe('2027-01-04');
    expect(shiftWeek('2027-01-04', -1)).toBe('2026-12-28');
  });

  it('lists the 7 days from Monday, across a DST change', () => {
    expect(weekDays('2027-03-08')).toEqual([
      '2027-03-08',
      '2027-03-09',
      '2027-03-10',
      '2027-03-11',
      '2027-03-12',
      '2027-03-13',
      '2027-03-14',
    ]);
  });
});
