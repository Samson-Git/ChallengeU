import { z } from 'zod';
import { IsoDateTimeSchema } from './common';
import type { SlotDurationMinutes } from './enums';

export const CreateSlotRequestSchema = z.object({
  startsAt: IsoDateTimeSchema,
  durationMinutes: z.union([z.literal(30), z.literal(60)]),
});
export type CreateSlotRequest = z.infer<typeof CreateSlotRequestSchema>;

export interface SlotDto {
  id: string;
  coachId: string;
  startsAt: string;
  endsAt: string;
  durationMinutes: SlotDurationMinutes;
  isBooked: boolean;
  isBookable: boolean;
}
