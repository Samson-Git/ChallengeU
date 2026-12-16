/**
 * Demo data, relative to "now" so the demo always works.
 * Idempotent: wipes every table (FK-safe order), then inserts.
 * Run with `npx prisma db seed` (tsx prisma/seed.ts).
 */
import { randomUUID } from 'node:crypto';
import {
  BookingStatus,
  EnrollmentStatus,
  NotificationType,
  PrismaClient,
  UserRole,
} from '@prisma/client';
import { formatInTimeZone, fromZonedTime } from 'date-fns-tz';

const prisma = new PrismaClient();

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const SLOT_WINDOW_DAYS = 14;

/** Regular weekday template, in the coach's own time zone. Consecutive on purpose. */
const DAILY_TEMPLATE: ReadonlyArray<{ time: string; minutes: 30 | 60 }> = [
  { time: '09:00', minutes: 30 },
  { time: '09:30', minutes: 30 },
  { time: '10:00', minutes: 60 },
  { time: '14:00', minutes: 60 },
  { time: '15:00', minutes: 30 },
];

interface SeedUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  timezone: string;
  enrollment?: EnrollmentStatus;
}

interface SeedSlot {
  id: string;
  coachId: string;
  startsAt: Date;
  endsAt: Date;
}

function user(
  name: string,
  localPart: string,
  role: UserRole,
  timezone: string,
  enrollment?: EnrollmentStatus,
): SeedUser {
  return { id: randomUUID(), email: `${localPart}@challengeu.test`, name, role, timezone, enrollment };
}

function slot(coachId: string, startsAt: Date, minutes: number): SeedSlot {
  return { id: randomUUID(), coachId, startsAt, endsAt: new Date(startsAt.getTime() + minutes * MINUTE) };
}

const overlaps = (a: SeedSlot, b: SeedSlot) => a.startsAt < b.endsAt && b.startsAt < a.endsAt;

/** Calendar dates (yyyy-MM-dd) of weekdays from today to today + 13, as seen in `timezone`. */
function upcomingWeekdays(now: Date, timezone: string): string[] {
  const [y, m, d] = formatInTimeZone(now, timezone, 'yyyy-MM-dd').split('-').map(Number);
  const dates: string[] = [];
  for (let offset = 0; offset < SLOT_WINDOW_DAYS; offset++) {
    const day = new Date(Date.UTC(y, m - 1, d + offset));
    const weekday = day.getUTCDay();
    if (weekday !== 0 && weekday !== 6) dates.push(day.toISOString().slice(0, 10));
  }
  return dates;
}

function regularSlots(coach: SeedUser, now: Date): SeedSlot[] {
  return upcomingWeekdays(now, coach.timezone).flatMap((date) =>
    DAILY_TEMPLATE.map(({ time, minutes }) =>
      slot(coach.id, fromZonedTime(`${date}T${time}:00`, coach.timezone), minutes),
    ).filter((s) => s.startsAt > now),
  );
}

/** Bookings picked by target stay cancellable: they start more than 24h from now. */
const MIN_LEAD = 25 * HOUR;

/** Free slot closest to `target` (weekends have no slots), starting at least MIN_LEAD from now. */
function slotNear(slots: SeedSlot[], now: Date, target: Date, taken: Set<string>): SeedSlot {
  const distance = (s: SeedSlot) => Math.abs(s.startsAt.getTime() - target.getTime());
  const found = slots
    .filter((s) => s.startsAt.getTime() - now.getTime() >= MIN_LEAD && !taken.has(s.id))
    .sort((a, b) => distance(a) - distance(b))[0];
  if (!found) throw new Error(`No free slot near ${target.toISOString()}`);
  taken.add(found.id);
  return found;
}

function assertNoOverlap(slots: SeedSlot[]): void {
  const byCoach = new Map<string, SeedSlot[]>();
  for (const s of slots) byCoach.set(s.coachId, [...(byCoach.get(s.coachId) ?? []), s]);
  for (const coachSlots of byCoach.values()) {
    coachSlots.sort((a, b) => a.startsAt.getTime() - b.startsAt.getTime());
    for (let i = 1; i < coachSlots.length; i++) {
      if (overlaps(coachSlots[i - 1], coachSlots[i])) {
        throw new Error(`Overlapping seed slots at ${coachSlots[i].startsAt.toISOString()}`);
      }
    }
  }
}

function confirmationMessage(student: SeedUser, coach: SeedUser, startsAt: Date): string {
  const when = new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: student.timezone,
  }).format(startsAt);
  const zone = new Intl.DateTimeFormat('en-US', { timeZone: student.timezone, timeZoneName: 'short' })
    .formatToParts(startsAt)
    .find((p) => p.type === 'timeZoneName')?.value;
  return `Your session with ${coach.name} on ${when} ${zone} is confirmed.`;
}

async function main(): Promise<void> {
  const now = new Date();

  // --- Users -------------------------------------------------------------
  const sophie = user('Sophie Tremblay', 'sophie.coach', UserRole.COACH, 'America/Toronto');
  const liam = user('Liam Chen', 'liam.coach', UserRole.COACH, 'America/Vancouver');
  const camille = user('Camille Dubois', 'camille.coach', UserRole.COACH, 'Europe/Paris');
  const alice = user('Alice Martin', 'alice.student', UserRole.STUDENT, 'America/Toronto', EnrollmentStatus.ACTIVE);
  const ben = user('Ben Wong', 'ben.student', UserRole.STUDENT, 'America/Vancouver', EnrollmentStatus.ACTIVE);
  const chloe = user('Chloe Bernard', 'chloe.student', UserRole.STUDENT, 'Europe/Paris', EnrollmentStatus.ACTIVE);
  const david = user('David Roy', 'david.student', UserRole.STUDENT, 'America/Toronto', EnrollmentStatus.SUSPENDED);
  const emma = user('Emma Gagnon', 'emma.enrollment', UserRole.ENROLLMENT_STAFF, 'America/Toronto');
  const users = [sophie, liam, camille, alice, ben, chloe, david, emma];

  // --- Slots -------------------------------------------------------------
  // Extra Sophie slot ~20h from now (rounded up to :00/:30): bookable, but too close to cancel.
  const halfHour = 30 * MINUTE;
  const soonStart = new Date(Math.ceil((now.getTime() + 20 * HOUR) / halfHour) * halfHour);
  const sophieSoon = slot(sophie.id, soonStart, 30);
  const sophieSlots = [sophieSoon, ...regularSlots(sophie, now).filter((s) => !overlaps(s, sophieSoon))];
  const liamSlots = regularSlots(liam, now);
  const camilleSlots = regularSlots(camille, now);

  // Past 60-min Camille slot (yesterday 10:00 Paris time) for Chloe's history.
  const yesterdayParis = formatInTimeZone(new Date(now.getTime() - DAY), camille.timezone, 'yyyy-MM-dd');
  const camillePast = slot(camille.id, fromZonedTime(`${yesterdayParis}T10:00:00`, camille.timezone), 60);

  const slots = [...sophieSlots, ...liamSlots, ...camilleSlots, camillePast];
  assertNoOverlap(slots);

  // --- Bookings ----------------------------------------------------------
  const taken = new Set<string>([sophieSoon.id, camillePast.id]);
  const coachOf = new Map(users.map((u) => [u.id, u]));
  const bookings: Array<{
    slot: SeedSlot;
    student: SeedUser;
    status: BookingStatus;
    createdAt: Date;
    cancelledAt?: Date;
  }> = [
    // Alice: 2 upcoming ACTIVE bookings (one < 24h away, not cancellable) → she can book exactly one more.
    { slot: sophieSoon, student: alice, status: BookingStatus.ACTIVE, createdAt: new Date(now.getTime() - 2 * DAY) },
    { slot: slotNear(sophieSlots, now, new Date(now.getTime() + 3 * DAY), taken), student: alice, status: BookingStatus.ACTIVE, createdAt: new Date(now.getTime() - DAY) },
    // Ben: one ACTIVE booking ~2 days ahead + one CANCELLED booking kept as history (slot is free again).
    { slot: slotNear(liamSlots, now, new Date(now.getTime() + 2 * DAY), taken), student: ben, status: BookingStatus.ACTIVE, createdAt: new Date(now.getTime() - DAY) },
    { slot: slotNear(liamSlots, now, new Date(now.getTime() + 4 * DAY), taken), student: ben, status: BookingStatus.CANCELLED, createdAt: new Date(now.getTime() - 3 * DAY), cancelledAt: new Date(now.getTime() - 2 * DAY) },
    // David: booked before his suspension; the booking stays ACTIVE.
    { slot: slotNear(camilleSlots, now, new Date(now.getTime() + 5 * DAY), taken), student: david, status: BookingStatus.ACTIVE, createdAt: new Date(now.getTime() - 4 * DAY) },
    // Chloe: a past session, for history.
    { slot: camillePast, student: chloe, status: BookingStatus.ACTIVE, createdAt: new Date(now.getTime() - 5 * DAY) },
  ];

  // --- Write -------------------------------------------------------------
  await prisma.$transaction([
    prisma.notification.deleteMany(),
    prisma.booking.deleteMany(),
    prisma.availabilitySlot.deleteMany(),
    prisma.enrollment.deleteMany(),
    prisma.user.deleteMany(),

    prisma.user.createMany({
      data: users.map(({ id, email, name, role, timezone }) => ({ id, email, name, role, timezone })),
    }),
    prisma.enrollment.createMany({
      data: users
        .filter((u) => u.enrollment)
        .map((u) => ({ studentId: u.id, status: u.enrollment!, enrolledAt: new Date(now.getTime() - 30 * DAY) })),
    }),
    prisma.availabilitySlot.createMany({
      data: slots.map(({ id, coachId, startsAt, endsAt }) => ({ id, coachId, startsAt, endsAt })),
    }),
    ...bookings.flatMap(({ slot: s, student, status, createdAt, cancelledAt }) => {
      const bookingId = randomUUID();
      const coach = coachOf.get(s.coachId)!;
      return [
        prisma.booking.create({
          data: {
            id: bookingId,
            slotId: s.id,
            activeSlotId: status === BookingStatus.ACTIVE ? s.id : null,
            studentId: student.id,
            coachId: s.coachId,
            startsAt: s.startsAt,
            endsAt: s.endsAt,
            status,
            createdAt,
            cancelledAt: cancelledAt ?? null,
          },
        }),
        prisma.notification.create({
          data: {
            recipientId: student.id,
            type: NotificationType.BOOKING_CONFIRMED,
            message: confirmationMessage(student, coach, s.startsAt),
            bookingId,
            createdAt,
          },
        }),
      ];
    }),
  ]);

  console.log(`Seeded ${users.length} users, ${slots.length} slots, ${bookings.length} bookings.\n`);
  console.log('Demo accounts (log in with the email only):');
  console.table(users.map(({ name, email, role, timezone }) => ({ name, email, role, timezone })));
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
