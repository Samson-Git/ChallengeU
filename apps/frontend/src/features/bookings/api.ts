import type {
  BookingDto,
  BookingEligibilityDto,
  BookingScope,
  CoachDto,
  SlotDto,
} from '@challengeu/contracts';
import { apiFetch } from '../../shared/api';

export const fetchCoaches = () => apiFetch<CoachDto[]>('/coaches');

export const fetchCoachSlots = (coachId: string, range: { from: string; to: string }) =>
  apiFetch<SlotDto[]>(`/coaches/${coachId}/slots`, { query: range });

export const createBooking = (slotId: string) =>
  apiFetch<BookingDto>('/bookings', { method: 'POST', body: { slotId } });

export const fetchMyBookings = (scope: BookingScope) =>
  apiFetch<BookingDto[]>('/bookings/mine', { query: { scope } });

export const cancelBooking = (bookingId: string) =>
  apiFetch<BookingDto>(`/bookings/${bookingId}/cancel`, { method: 'POST' });

export const fetchEligibility = () => apiFetch<BookingEligibilityDto>('/bookings/eligibility');
