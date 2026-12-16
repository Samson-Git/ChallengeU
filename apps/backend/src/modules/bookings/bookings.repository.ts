import { Injectable } from '@nestjs/common';
import { Prisma, type Booking as BookingRow } from '@prisma/client';
import type { BookingScope } from '@challengeu/contracts';
import { PrismaService } from '../../database/prisma.service';
import type { Slot } from '../availability';
import type { Booking } from './booking';
import { BookingAlreadyCancelledError, SlotAlreadyBookedError } from './domain/booking.errors';
import { assertWithinUpcomingLimit } from './domain/booking.policy';

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  slotId: row.slotId,
  studentId: row.studentId,
  coachId: row.coachId,
  startsAt: row.startsAt,
  endsAt: row.endsAt,
  status: row.status,
  createdAt: row.createdAt,
  cancelledAt: row.cancelledAt,
});

/** P2002 on the UNIQUE active_slot_id: another ACTIVE booking already holds this slot. */
const isActiveSlotConflict = (error: unknown): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError &&
  error.code === 'P2002' &&
  /active_?slot_?id/i.test(JSON.stringify(error.meta?.['target'] ?? ''));

const upcomingActive = (now: Date): Prisma.BookingWhereInput => ({ status: 'ACTIVE', startsAt: { gt: now } });

@Injectable()
export class BookingsRepository {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Books a slot, safe under concurrency (READ COMMITTED):
   * - rule 4 (max 3 upcoming): the student's row is locked FIRST, so their concurrent bookings are
   *   serialized and the count below cannot be stale;
   * - rule 3 (one ACTIVE booking per slot): enforced by the UNIQUE active_slot_id constraint.
   */
  async createActiveBooking(input: { studentId: string; slot: Slot; now: Date }): Promise<Booking> {
    const { studentId, slot, now } = input;
    try {
      return await this.prisma.$transaction(
        async (tx) => {
          await tx.$queryRaw`SELECT id FROM "users" WHERE id = ${studentId} FOR UPDATE`;

          const upcomingCount = await tx.booking.count({ where: { studentId, ...upcomingActive(now) } });
          assertWithinUpcomingLimit(upcomingCount);

          const row = await tx.booking.create({
            data: {
              slotId: slot.id,
              activeSlotId: slot.id,
              studentId,
              coachId: slot.coachId,
              startsAt: slot.startsAt,
              endsAt: slot.endsAt,
              status: 'ACTIVE',
            },
          });
          return toBooking(row);
        },
        { maxWait: 5000, timeout: 10000 },
      );
    } catch (error) {
      if (isActiveSlotConflict(error)) throw new SlotAlreadyBookedError();
      throw error;
    }
  }

  /** Rule 7: keeps the row (history) and frees the slot. Conditional, so a double cancel cannot slip through. */
  async cancel(bookingId: string, now: Date): Promise<Booking> {
    const { count } = await this.prisma.booking.updateMany({
      where: { id: bookingId, status: 'ACTIVE' },
      data: { status: 'CANCELLED', activeSlotId: null, cancelledAt: now },
    });
    if (count === 0) throw new BookingAlreadyCancelledError();
    return toBooking(await this.prisma.booking.findUniqueOrThrow({ where: { id: bookingId } }));
  }

  async findById(bookingId: string): Promise<Booking | null> {
    const row = await this.prisma.booking.findUnique({ where: { id: bookingId } });
    return row && toBooking(row);
  }

  listForStudent(studentId: string, scope: BookingScope, now: Date): Promise<Booking[]> {
    return this.list({ studentId }, scope, now);
  }

  listForCoach(coachId: string, scope: BookingScope, now: Date): Promise<Booking[]> {
    return this.list({ coachId }, scope, now);
  }

  /** Ids, among `slotIds`, of the slots held by an ACTIVE booking. */
  async findActiveSlotIds(slotIds: readonly string[]): Promise<Set<string>> {
    if (slotIds.length === 0) return new Set();
    const rows = await this.prisma.booking.findMany({
      where: { activeSlotId: { in: [...slotIds] } },
      select: { activeSlotId: true },
    });
    return new Set(rows.flatMap((row) => (row.activeSlotId ? [row.activeSlotId] : [])));
  }

  countUpcomingActive(studentId: string, now: Date): Promise<number> {
    return this.prisma.booking.count({ where: { studentId, ...upcomingActive(now) } });
  }

  /** upcoming = ACTIVE and not started yet, soonest first; all = full history, most recent first. */
  private async list(owner: Prisma.BookingWhereInput, scope: BookingScope, now: Date): Promise<Booking[]> {
    const rows = await this.prisma.booking.findMany({
      where: scope === 'upcoming' ? { ...owner, ...upcomingActive(now) } : owner,
      orderBy: { startsAt: scope === 'upcoming' ? 'asc' : 'desc' },
    });
    return rows.map(toBooking);
  }
}
