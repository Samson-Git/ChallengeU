/** Availability rules. Pure functions: no framework, no database. */
import { SLOT_DURATIONS_MINUTES } from '@challengeu/contracts';
import { InvalidSlotDurationError, SlotInPastError } from './availability.errors';

/** Rule 1: a slot lasts exactly 30 or 60 minutes. */
export const ALLOWED_SLOT_DURATIONS_MINUTES: readonly number[] = SLOT_DURATIONS_MINUTES;

/** A half-open time interval [startsAt, endsAt). */
export interface Interval {
  startsAt: Date;
  endsAt: Date;
}

export const slotEnd = (startsAt: Date, durationMinutes: number): Date =>
  new Date(startsAt.getTime() + durationMinutes * 60_000);

/** Rule 1: allowed duration, and a start strictly in the future. */
export function assertValidNewSlot(input: { startsAt: Date; durationMinutes: number; now: Date }): void {
  if (!ALLOWED_SLOT_DURATIONS_MINUTES.includes(input.durationMinutes)) {
    throw new InvalidSlotDurationError(input.durationMinutes, ALLOWED_SLOT_DURATIONS_MINUTES);
  }
  if (input.startsAt.getTime() <= input.now.getTime()) {
    throw new SlotInPastError();
  }
}

/**
 * Rule 2: half-open intervals overlap when each starts before the other ends.
 * Consecutive slots (one ends exactly when the next starts) do not overlap.
 */
export const overlaps = (a: Interval, b: Interval): boolean =>
  a.startsAt.getTime() < b.endsAt.getTime() && b.startsAt.getTime() < a.endsAt.getTime();
