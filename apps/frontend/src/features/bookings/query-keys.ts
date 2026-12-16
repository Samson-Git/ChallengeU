import type { BookingScope } from '@challengeu/contracts';

/** Every query key of the bookings feature, in one place. */
export const bookingKeys = {
  coaches: ['coaches'] as const,
  slots: ['slots'] as const,
  coachSlots: (coachId: string, from: string, to: string) => ['slots', coachId, from, to] as const,
  bookings: ['bookings'] as const,
  myBookings: (scope: BookingScope) => ['bookings', 'mine', scope] as const,
  eligibility: ['eligibility'] as const,
};
