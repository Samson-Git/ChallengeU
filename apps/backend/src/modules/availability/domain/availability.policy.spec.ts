import { assertValidNewSlot, overlaps, type Interval } from './availability.policy';
import { InvalidSlotDurationError, SlotInPastError } from './availability.errors';

const now = new Date('2026-03-01T12:00:00Z');
const tomorrow = new Date('2026-03-02T09:00:00Z');
const at = (start: string, end: string): Interval => ({ startsAt: new Date(start), endsAt: new Date(end) });

describe('assertValidNewSlot', () => {
  it.each([30, 60])('accepts a %i-minute slot in the future', (durationMinutes) => {
    expect(() => assertValidNewSlot({ startsAt: tomorrow, durationMinutes, now })).not.toThrow();
  });

  it('rejects a 45-minute slot with INVALID_SLOT_DURATION', () => {
    expect(() => assertValidNewSlot({ startsAt: tomorrow, durationMinutes: 45, now })).toThrow(
      InvalidSlotDurationError,
    );
  });

  it('rejects a slot starting in the past with SLOT_IN_PAST', () => {
    const yesterday = new Date('2026-02-28T09:00:00Z');
    expect(() => assertValidNewSlot({ startsAt: yesterday, durationMinutes: 30, now })).toThrow(SlotInPastError);
  });

  it('rejects a slot starting exactly now', () => {
    expect(() => assertValidNewSlot({ startsAt: now, durationMinutes: 30, now })).toThrow(SlotInPastError);
  });
});

describe('overlaps', () => {
  const nineToTen = at('2026-03-02T09:00:00Z', '2026-03-02T10:00:00Z');

  it('detects partially overlapping slots', () => {
    expect(overlaps(nineToTen, at('2026-03-02T09:30:00Z', '2026-03-02T10:30:00Z'))).toBe(true);
  });

  it('treats consecutive slots (end == next start) as not overlapping', () => {
    expect(overlaps(nineToTen, at('2026-03-02T10:00:00Z', '2026-03-02T10:30:00Z'))).toBe(false);
    expect(overlaps(at('2026-03-02T08:30:00Z', '2026-03-02T09:00:00Z'), nineToTen)).toBe(false);
  });

  it('detects a slot contained in another, in both directions', () => {
    const inner = at('2026-03-02T09:15:00Z', '2026-03-02T09:45:00Z');
    expect(overlaps(nineToTen, inner)).toBe(true);
    expect(overlaps(inner, nineToTen)).toBe(true);
  });

  it('detects identical slots', () => {
    expect(overlaps(nineToTen, at('2026-03-02T09:00:00Z', '2026-03-02T10:00:00Z'))).toBe(true);
  });
});
