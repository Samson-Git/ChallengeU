import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { BookingScope } from '@challengeu/contracts';
import { sharedQueryKeys } from '../../shared/api';
import { cancelBooking, createBooking, fetchCoachSlots, fetchCoaches, fetchEligibility, fetchMyBookings } from './api';
import { bookingKeys } from './query-keys';

export const useCoaches = () => useQuery({ queryKey: bookingKeys.coaches, queryFn: fetchCoaches, staleTime: 5 * 60_000 });

export const useCoachSlots = (coachId: string | undefined, range: { from: string; to: string }) =>
  useQuery({
    queryKey: bookingKeys.coachSlots(coachId ?? '', range.from, range.to),
    queryFn: () => fetchCoachSlots(coachId as string, range),
    enabled: Boolean(coachId),
  });

export const useMyBookings = (scope: BookingScope, options: { enabled?: boolean } = {}) =>
  useQuery({ queryKey: bookingKeys.myBookings(scope), queryFn: () => fetchMyBookings(scope), enabled: options.enabled });

export const useEligibility = () => useQuery({ queryKey: bookingKeys.eligibility, queryFn: fetchEligibility });

/** After a booking or a cancellation (successful or not), everything derived from bookings may have changed. */
function useInvalidateBookingData() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      [bookingKeys.slots, bookingKeys.bookings, bookingKeys.eligibility, sharedQueryKeys.notifications].map((queryKey) =>
        queryClient.invalidateQueries({ queryKey }),
      ),
    );
}

export function useBookSlot() {
  const invalidate = useInvalidateBookingData();
  // onSettled: also refetch after a failure, e.g. SLOT_ALREADY_BOOKED when somebody booked it first.
  return useMutation({ mutationFn: (slotId: string) => createBooking(slotId), onSettled: invalidate });
}

export function useCancelBooking() {
  const invalidate = useInvalidateBookingData();
  return useMutation({ mutationFn: (bookingId: string) => cancelBooking(bookingId), onSettled: invalidate });
}
