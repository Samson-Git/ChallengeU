import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { CreateSlotRequest } from '@challengeu/contracts';
import { fetchMySlots, publishSlot } from './api';

export const availabilityKeys = {
  slots: ['slots'] as const,
  coachSlots: (coachId: string, from: string, to: string) => ['slots', coachId, from, to] as const,
};

export const useMySlots = (coachId: string, range: { from: string; to: string }) =>
  useQuery({
    queryKey: availabilityKeys.coachSlots(coachId, range.from, range.to),
    queryFn: () => fetchMySlots(coachId, range),
  });

export function usePublishSlot() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: CreateSlotRequest) => publishSlot(request),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: availabilityKeys.slots }),
  });
}
