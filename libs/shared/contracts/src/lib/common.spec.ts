import { DateRangeQuerySchema, IsoDateTimeSchema } from './common';

describe('IsoDateTimeSchema', () => {
  it('accepts a UTC instant ending with Z', () => {
    expect(IsoDateTimeSchema.safeParse('2026-03-01T14:00:00Z').success).toBe(true);
  });

  it('rejects an instant with an offset such as +02:00', () => {
    expect(IsoDateTimeSchema.safeParse('2026-03-01T14:00:00+02:00').success).toBe(false);
  });
});

describe('DateRangeQuerySchema', () => {
  const from = '2026-03-01T00:00:00Z';

  it('accepts a range of exactly 14 days', () => {
    expect(DateRangeQuerySchema.safeParse({ from, to: '2026-03-15T00:00:00Z' }).success).toBe(true);
  });

  it('rejects "to" equal to "from"', () => {
    expect(DateRangeQuerySchema.safeParse({ from, to: from }).success).toBe(false);
  });

  it('rejects "to" before "from"', () => {
    expect(DateRangeQuerySchema.safeParse({ from, to: '2026-02-28T00:00:00Z' }).success).toBe(false);
  });

  it('rejects a range over 14 days', () => {
    expect(DateRangeQuerySchema.safeParse({ from, to: '2026-03-15T00:00:01Z' }).success).toBe(false);
  });
});
