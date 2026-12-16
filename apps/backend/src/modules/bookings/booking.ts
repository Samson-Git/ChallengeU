import type { BookingStatus } from '@challengeu/contracts';

export interface Booking {
  id: string;
  slotId: string;
  studentId: string;
  coachId: string;
  /** Snapshot of the slot at booking time. */
  startsAt: Date;
  endsAt: Date;
  status: BookingStatus;
  createdAt: Date;
  cancelledAt: Date | null;
}
