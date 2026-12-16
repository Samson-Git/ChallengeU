/**
 * Booking rules, all in one place. Pure functions: no framework, no database, "now" is a parameter.
 * Concurrency-safe enforcement (row lock, unique active slot) lives in BookingsRepository.
 */
import type { BookingEligibilityDto, BookingIneligibilityReason, BookingStatus } from '@challengeu/contracts';
import type { StudentAccessStatus } from '../ports/student-access.port';
import {
  BookingAlreadyCancelledError,
  BookingLimitReachedError,
  CancellationTooLateError,
  SlotAlreadyStartedError,
  StudentNotEnrolledError,
  StudentSuspendedError,
} from './booking.errors';

/** Rule 4: a student holds at most 3 upcoming ACTIVE bookings (cancelled and past ones do not count). */
export const MAX_UPCOMING_BOOKINGS = 3;

/** Rule 6: cancelling requires at least 24h notice (exactly 24h is allowed). */
export const CANCELLATION_NOTICE_MS = 24 * 60 * 60 * 1000;

/** Rule 5 (only ACTIVE enrollments book) + a slot that has not started yet. */
export function assertCanBook(input: { accessStatus: StudentAccessStatus; slotStartsAt: Date; now: Date }): void {
  if (input.accessStatus === 'SUSPENDED') throw new StudentSuspendedError();
  if (input.accessStatus === 'NOT_ENROLLED') throw new StudentNotEnrolledError();
  if (input.slotStartsAt.getTime() <= input.now.getTime()) throw new SlotAlreadyStartedError();
}

/** Rule 4. `upcomingActiveCount` must be counted while holding the student's row lock. */
export function assertWithinUpcomingLimit(upcomingActiveCount: number): void {
  if (upcomingActiveCount >= MAX_UPCOMING_BOOKINGS) throw new BookingLimitReachedError(MAX_UPCOMING_BOOKINGS);
}

/** Rule 6: an ACTIVE booking starting in 24h or more. */
export function canCancel(input: { status: BookingStatus; startsAt: Date; now: Date }): boolean {
  return input.status === 'ACTIVE' && input.startsAt.getTime() - input.now.getTime() >= CANCELLATION_NOTICE_MS;
}

export function assertCanCancel(input: { status: BookingStatus; startsAt: Date; now: Date }): void {
  if (input.status !== 'ACTIVE') throw new BookingAlreadyCancelledError();
  if (!canCancel(input)) throw new CancellationTooLateError();
}

/** Rules 4 and 5, as shown to the student before they try to book. */
export function getEligibility(input: {
  accessStatus: StudentAccessStatus;
  upcomingActiveCount: number;
}): BookingEligibilityDto {
  const reason: BookingIneligibilityReason | null =
    input.accessStatus === 'SUSPENDED'
      ? 'STUDENT_SUSPENDED'
      : input.accessStatus === 'NOT_ENROLLED'
        ? 'STUDENT_NOT_ENROLLED'
        : input.upcomingActiveCount >= MAX_UPCOMING_BOOKINGS
          ? 'BOOKING_LIMIT_REACHED'
          : null;

  return {
    canBook: reason === null,
    reason,
    upcomingCount: input.upcomingActiveCount,
    maxUpcoming: MAX_UPCOMING_BOOKINGS,
  };
}
