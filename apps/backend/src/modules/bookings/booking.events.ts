/**
 * Public event contract of the bookings module. Emitted AFTER the transaction commits.
 * Listeners (e.g. notifications) depend on this file; bookings never imports its listeners.
 */
export const BOOKING_CREATED = 'booking.created';
export const BOOKING_CANCELLED = 'booking.cancelled';

export interface BookingEvent {
  bookingId: string;
  studentId: string;
  coachId: string;
  startsAt: Date;
  endsAt: Date;
  occurredAt: Date;
}
