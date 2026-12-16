import type { BookingDto, PersonRefDto } from '@challengeu/contracts';
import type { DirectoryUser } from '../users';
import type { Booking } from './booking';

const personRef = (id: string, users: Map<string, DirectoryUser>): PersonRefDto => ({
  id,
  name: users.get(id)?.name ?? 'Unknown user',
});

export const toBookingDto = (
  booking: Booking,
  users: Map<string, DirectoryUser>,
  canCancel: boolean,
): BookingDto => ({
  id: booking.id,
  status: booking.status,
  startsAt: booking.startsAt.toISOString(),
  endsAt: booking.endsAt.toISOString(),
  coach: personRef(booking.coachId, users),
  student: personRef(booking.studentId, users),
  createdAt: booking.createdAt.toISOString(),
  cancelledAt: booking.cancelledAt?.toISOString() ?? null,
  canCancel,
});
