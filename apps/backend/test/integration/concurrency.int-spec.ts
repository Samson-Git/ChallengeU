/**
 * Real parallel HTTP requests (Promise.all) against real PostgreSQL.
 * Proves the rules hold under races: enforced by the database (unique active_slot_id, row locks),
 * never by "check then insert" in application code.
 */
import type { AvailabilitySlot, User } from '@prisma/client';
import type { Response } from 'supertest';
import { createTestApp, factories, HOUR, MINUTE, resetDatabase, tokenFor, type TestApp } from './support';

/** "201", "409 SLOT_ALREADY_BOOKED", ... → occurrences. */
const tally = (responses: Response[]) =>
  responses.reduce<Record<string, number>>((acc, res) => {
    const key = res.body?.code ? `${res.status} ${res.body.code}` : String(res.status);
    acc[key] = (acc[key] ?? 0) + 1;
    return acc;
  }, {});

describe('Concurrency', () => {
  let t: TestApp;
  let f: ReturnType<typeof factories>;
  let coach: User;

  beforeAll(async () => {
    t = await createTestApp();
    f = factories(t.prisma, t.clock);
  });
  afterAll(() => t.app.close());

  beforeEach(async () => {
    t.clock.reset();
    await resetDatabase(t.prisma);
    coach = await f.createCoach();
  });

  it('a) 10 students booking the same slot at once → exactly one 201, nine 409 SLOT_ALREADY_BOOKED', async () => {
    const slot = await f.createSlot(coach.id, t.clock.fromNow(72 * HOUR));
    const students = await Promise.all(Array.from({ length: 10 }, (_, i) => f.createStudent('ACTIVE', `Student ${i}`)));
    const tokens = await Promise.all(students.map((s) => tokenFor(t.api, s)));

    const responses = await Promise.all(tokens.map((token) => t.api.post('/bookings', token, { slotId: slot.id })));

    expect(tally(responses)).toEqual({ '201': 1, '409 SLOT_ALREADY_BOOKED': 9 });
    expect(await t.prisma.booking.count({ where: { slotId: slot.id, status: 'ACTIVE' } })).toBe(1);
  });

  it('b) a student with 2 upcoming bookings sending 5 bookings at once → exactly one 201, four 422 BOOKING_LIMIT_REACHED', async () => {
    const student = await f.createStudent();
    const token = await tokenFor(t.api, student);
    const slots: AvailabilitySlot[] = [];
    for (let i = 0; i < 7; i++) slots.push(await f.createSlot(coach.id, t.clock.fromNow((48 + i) * HOUR)));
    await f.createBooking(student.id, slots[0]);
    await f.createBooking(student.id, slots[1]);

    const responses = await Promise.all(slots.slice(2).map((s) => t.api.post('/bookings', token, { slotId: s.id })));

    expect(tally(responses)).toEqual({ '201': 1, '422 BOOKING_LIMIT_REACHED': 4 });
    expect(
      await t.prisma.booking.count({ where: { studentId: student.id, status: 'ACTIVE', startsAt: { gt: t.clock.now() } } }),
    ).toBe(3);
  });

  it('c) the same coach publishing 5 overlapping slots at once → exactly one 201, four 409 SLOT_OVERLAP', async () => {
    const token = await tokenFor(t.api, coach);
    const base = t.clock.fromNow(48 * HOUR).getTime();
    // 60-minute slots starting 10 minutes apart: every pair overlaps.
    const starts = [0, 10, 20, 30, 40].map((m) => new Date(base + m * MINUTE).toISOString());

    const responses = await Promise.all(
      starts.map((startsAt) => t.api.post('/availability', token, { startsAt, durationMinutes: 60 })),
    );

    expect(tally(responses)).toEqual({ '201': 1, '409 SLOT_OVERLAP': 4 });
    expect(await t.prisma.availabilitySlot.count({ where: { coachId: coach.id } })).toBe(1);
  });

  it('d) the same booking cancelled twice at once → one 200, one 409 BOOKING_ALREADY_CANCELLED', async () => {
    const student = await f.createStudent();
    const token = await tokenFor(t.api, student);
    const slot = await f.createSlot(coach.id, t.clock.fromNow(72 * HOUR));
    const booking = await f.createBooking(student.id, slot);

    const responses = await Promise.all([1, 2].map(() => t.api.post(`/bookings/${booking.id}/cancel`, token)));

    expect(tally(responses)).toEqual({ '200': 1, '409 BOOKING_ALREADY_CANCELLED': 1 });
    expect(await t.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toMatchObject({
      status: 'CANCELLED',
      activeSlotId: null,
    });
    // Only the winning cancellation emitted an event: one notification each for student and coach.
    await expect
      .poll(() => t.prisma.notification.count({ where: { bookingId: booking.id, type: 'BOOKING_CANCELLED' } }))
      .toBe(2);
  });
});
