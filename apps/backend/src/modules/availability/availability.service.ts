import { Inject, Injectable } from '@nestjs/common';
import type { CreateSlotRequest } from '@challengeu/contracts';
import { CLOCK, type Clock } from '../../common/clock';
import { AvailabilityRepository } from './availability.repository';
import { SlotNotFoundError } from './domain/availability.errors';
import { assertValidNewSlot, slotEnd } from './domain/availability.policy';
import type { Slot } from './slot';

@Injectable()
export class AvailabilityService {
  constructor(
    private readonly slots: AvailabilityRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  createSlot(coachId: string, request: CreateSlotRequest): Promise<Slot> {
    const startsAt = new Date(request.startsAt);
    assertValidNewSlot({ startsAt, durationMinutes: request.durationMinutes, now: this.clock.now() });
    return this.slots.createSlot(coachId, startsAt, slotEnd(startsAt, request.durationMinutes));
  }

  /** Slots starting in [from, to), ordered by start. */
  listSlots(coachId: string, from: Date, to: Date): Promise<Slot[]> {
    return this.slots.listSlots(coachId, from, to);
  }

  async getSlot(slotId: string): Promise<Slot> {
    const slot = await this.slots.findById(slotId);
    if (!slot) throw new SlotNotFoundError(slotId);
    return slot;
  }
}
