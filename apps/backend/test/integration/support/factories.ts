import { randomUUID } from 'node:crypto';
import type { BookingStatus, EnrollmentStatus, SupportedTimezone } from '@challengeu/contracts';
import type { AvailabilitySlot, Booking, User } from '@prisma/client';
import type { PrismaService } from '../../../src/database/prisma.service';
import type { Clock } from '../../../src/common/clock';
import { MINUTE } from './fake-clock';

/**
 * Direct database inserts, to arrange state (including the past) without going through the API.
 * Defaults that need "now" read the test app's fake clock, never the real time.
 */
export function factories(prisma: PrismaService, clock: Clock) {
  const createUser = (role: User['role'], name: string, timezone: SupportedTimezone) =>
    prisma.user.create({
      data: { email: `${role.toLowerCase()}-${randomUUID()}@challengeu.test`, name, role, timezone },
    });

  return {
    createCoach: (name = 'Test Coach', timezone: SupportedTimezone = 'America/Toronto') =>
      createUser('COACH', name, timezone),

    createStaff: () => createUser('ENROLLMENT_STAFF', 'Test Staff', 'America/Toronto'),

    async createStudent(
      status: EnrollmentStatus = 'ACTIVE',
      name = 'Test Student',
      timezone: SupportedTimezone = 'America/Toronto',
    ): Promise<User> {
      const student = await createUser('STUDENT', name, timezone);
      await prisma.enrollment.create({ data: { studentId: student.id, status } });
      return student;
    },

    /** A STUDENT account with no enrollment row. */
    createUnenrolledStudent: () => createUser('STUDENT', 'Unenrolled Student', 'America/Toronto'),

    createSlot: (coachId: string, startsAt: Date, minutes: 30 | 60 = 30): Promise<AvailabilitySlot> =>
      prisma.availabilitySlot.create({
        data: { coachId, startsAt, endsAt: new Date(startsAt.getTime() + minutes * MINUTE) },
      }),

    /** Respects the active_slot_id rule: set while ACTIVE, NULL once CANCELLED. */
    createBooking: (
      studentId: string,
      slot: AvailabilitySlot,
      status: BookingStatus = 'ACTIVE',
      cancelledAt: Date | null = status === 'CANCELLED' ? clock.now() : null,
    ): Promise<Booking> =>
      prisma.booking.create({
        data: {
          slotId: slot.id,
          activeSlotId: status === 'ACTIVE' ? slot.id : null,
          studentId,
          coachId: slot.coachId,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          status,
          cancelledAt,
        },
      }),
  };
}

export type Factories = ReturnType<typeof factories>;
