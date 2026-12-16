import { Injectable } from '@nestjs/common';
import type { AvailabilitySlot } from '@prisma/client';
import type { SlotDurationMinutes } from '@challengeu/contracts';
import { PrismaService } from '../../database/prisma.service';
import { SlotOverlapError } from './domain/availability.errors';
import type { Slot } from './slot';

const toSlot = (row: AvailabilitySlot): Slot => ({
  id: row.id,
  coachId: row.coachId,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  durationMinutes: ((row.endsAt.getTime() - row.startsAt.getTime()) / 60_000) as SlotDurationMinutes,
});

@Injectable()
export class AvailabilityRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Rule 2 (no overlap) under concurrency: lock the coach row first, so two publications by the same
   * coach are serialized; then check for overlap and insert inside the same transaction.
   */
  createSlot(coachId: string, startsAt: Date, endsAt: Date): Promise<Slot> {
    return this.prisma.$transaction(
      async (tx) => {
        await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${coachId} FOR UPDATE`;

        const overlapping = await tx.availabilitySlot.findFirst({
          where: { coachId, startsAt: { lt: endsAt }, endsAt: { gt: startsAt } },
          select: { id: true },
        });
        if (overlapping) throw new SlotOverlapError();

        return toSlot(await tx.availabilitySlot.create({ data: { coachId, startsAt, endsAt } }));
      },
      { maxWait: 5000, timeout: 10000 },
    );
  }

  /** Slots of a coach starting in [from, to), ordered by start. */
  async listSlots(coachId: string, from: Date, to: Date): Promise<Slot[]> {
    const rows = await this.prisma.availabilitySlot.findMany({
      where: { coachId, startsAt: { gte: from, lt: to } },
      orderBy: { startsAt: 'asc' },
    });
    return rows.map(toSlot);
  }

  async findById(slotId: string): Promise<Slot | null> {
    const row = await this.prisma.availabilitySlot.findUnique({ where: { id: slotId } });
    return row && toSlot(row);
  }
}
