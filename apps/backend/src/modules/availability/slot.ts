import type { SlotDurationMinutes } from '@challengeu/contracts';

export interface Slot {
  id: string;
  coachId: string;
  startsAt: Date;
  endsAt: Date;
  durationMinutes: SlotDurationMinutes;
}
