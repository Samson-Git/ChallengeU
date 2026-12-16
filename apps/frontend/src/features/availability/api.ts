import type { CreateSlotRequest, SlotDto } from '@challengeu/contracts';
import { apiFetch } from '../../shared/api';

export const publishSlot = (request: CreateSlotRequest) =>
  apiFetch<SlotDto>('/availability', { method: 'POST', body: request });

export const fetchMySlots = (coachId: string, range: { from: string; to: string }) =>
  apiFetch<SlotDto[]>(`/coaches/${coachId}/slots`, { query: range });
