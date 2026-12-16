import {
  assertCanBook,
  assertCanCancel,
  assertWithinUpcomingLimit,
  canCancel,
  CANCELLATION_NOTICE_MS,
  getEligibility,
} from './booking.policy';
import {
  BookingAlreadyCancelledError,
  BookingLimitReachedError,
  CancellationTooLateError,
  SlotAlreadyStartedError,
  StudentNotEnrolledError,
  StudentSuspendedError,
} from './booking.errors';

const now = new Date('2026-03-01T12:00:00Z');
const inMs = (ms: number) => new Date(now.getTime() + ms);
const tomorrow = inMs(CANCELLATION_NOTICE_MS + 60_000);

describe('assertCanBook', () => {
  it('allows an ACTIVE student to book a future slot', () => {
    expect(() => assertCanBook({ accessStatus: 'ACTIVE', slotStartsAt: tomorrow, now })).not.toThrow();
  });

  it('rejects a suspended student with STUDENT_SUSPENDED', () => {
    expect(() => assertCanBook({ accessStatus: 'SUSPENDED', slotStartsAt: tomorrow, now })).toThrow(
      StudentSuspendedError,
    );
  });

  it('rejects a student who is not enrolled with STUDENT_NOT_ENROLLED', () => {
    expect(() => assertCanBook({ accessStatus: 'NOT_ENROLLED', slotStartsAt: tomorrow, now })).toThrow(
      StudentNotEnrolledError,
    );
  });

  it('rejects a slot that has already started with SLOT_IN_PAST', () => {
    expect(() => assertCanBook({ accessStatus: 'ACTIVE', slotStartsAt: inMs(-1), now })).toThrow(
      SlotAlreadyStartedError,
    );
    expect(() => assertCanBook({ accessStatus: 'ACTIVE', slotStartsAt: now, now })).toThrow(SlotAlreadyStartedError);
  });
});

describe('assertWithinUpcomingLimit', () => {
  it('allows a booking when the student has 2 upcoming bookings', () => {
    expect(() => assertWithinUpcomingLimit(2)).not.toThrow();
  });

  it('rejects a 4th booking with BOOKING_LIMIT_REACHED', () => {
    expect(() => assertWithinUpcomingLimit(3)).toThrow(BookingLimitReachedError);
  });
});

describe('cancellation (24h notice)', () => {
  it('allows cancelling exactly 24h before the start', () => {
    const startsAt = inMs(CANCELLATION_NOTICE_MS);
    expect(canCancel({ status: 'ACTIVE', startsAt, now })).toBe(true);
    expect(() => assertCanCancel({ status: 'ACTIVE', startsAt, now })).not.toThrow();
  });

  it('rejects cancelling 24h minus 1 ms before the start with CANCELLATION_TOO_LATE', () => {
    const startsAt = inMs(CANCELLATION_NOTICE_MS - 1);
    expect(canCancel({ status: 'ACTIVE', startsAt, now })).toBe(false);
    expect(() => assertCanCancel({ status: 'ACTIVE', startsAt, now })).toThrow(CancellationTooLateError);
  });

  it('rejects cancelling an already cancelled booking with BOOKING_ALREADY_CANCELLED', () => {
    expect(canCancel({ status: 'CANCELLED', startsAt: tomorrow, now })).toBe(false);
    expect(() => assertCanCancel({ status: 'CANCELLED', startsAt: tomorrow, now })).toThrow(
      BookingAlreadyCancelledError,
    );
  });
});

describe('getEligibility', () => {
  it('lets an ACTIVE student under the limit book', () => {
    expect(getEligibility({ accessStatus: 'ACTIVE', upcomingActiveCount: 2 })).toEqual({
      canBook: true,
      reason: null,
      upcomingCount: 2,
      maxUpcoming: 3,
    });
  });

  it.each([
    ['SUSPENDED', 0, 'STUDENT_SUSPENDED'],
    ['NOT_ENROLLED', 0, 'STUDENT_NOT_ENROLLED'],
    ['ACTIVE', 3, 'BOOKING_LIMIT_REACHED'],
    ['SUSPENDED', 3, 'STUDENT_SUSPENDED'],
  ] as const)('access %s with %i upcoming → %s', (accessStatus, upcomingActiveCount, reason) => {
    expect(getEligibility({ accessStatus, upcomingActiveCount })).toMatchObject({ canBook: false, reason });
  });
});
