import type { SlotDto } from '@challengeu/contracts';
import type { Slot } from './slot';

/** `isBooked` / `isBookable` are decided by the caller (bookings owns that knowledge). */
export const toSlotDto = (slot: Slot, flags: { isBooked: boolean; isBookable: boolean }): SlotDto => ({
  id: slot.id,
  coachId: slot.coachId,
  startsAt: slot.startsAt.toISOString(),
  endsAt: slot.endsAt.toISOString(),
  durationMinutes: slot.durationMinutes,
  ...flags,
});
