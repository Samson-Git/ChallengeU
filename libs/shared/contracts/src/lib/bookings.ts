import { z } from 'zod';
import { IdSchema } from './common';
import type { BookingStatus } from './enums';

export const CreateBookingRequestSchema = z.object({ slotId: IdSchema });
export type CreateBookingRequest = z.infer<typeof CreateBookingRequestSchema>;

export const BookingScopeSchema = z.enum(['upcoming', 'all']).default('upcoming');
export type BookingScope = z.infer<typeof BookingScopeSchema>;

export interface PersonRefDto {
  id: string;
  name: string;
}

export interface BookingDto {
  id: string;
  status: BookingStatus;
  startsAt: string;
  endsAt: string;
  coach: PersonRefDto;
  student: PersonRefDto;
  createdAt: string;
  cancelledAt: string | null;
  canCancel: boolean;
}

export type BookingIneligibilityReason =
  | 'STUDENT_SUSPENDED'
  | 'STUDENT_NOT_ENROLLED'
  | 'BOOKING_LIMIT_REACHED';

export interface BookingEligibilityDto {
  canBook: boolean;
  reason: BookingIneligibilityReason | null;
  upcomingCount: number;
  maxUpcoming: number;
}
