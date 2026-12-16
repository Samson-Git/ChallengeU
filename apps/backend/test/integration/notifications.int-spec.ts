import type { AvailabilitySlot, User } from '@prisma/client';
import { createTestApp, factories, HOUR, resetDatabase, tokenFor, type TestApp } from './support';

describe('Notifications (rule 8)', () => {
  let t: TestApp;
  let f: ReturnType<typeof factories>;
  let coach: User;
  let student: User;
  let studentToken: string;
  let slot: AvailabilitySlot;

  beforeAll(async () => {
    t = await createTestApp();
    f = factories(t.prisma, t.clock);
  });
  afterAll(() => t.app.close());

  beforeEach(async () => {
    t.clock.reset();
    await resetDatabase(t.prisma);
    coach = await f.createCoach('Camille Dubois', 'Europe/Paris');
    student = await f.createStudent('ACTIVE', 'Ben Wong', 'America/Vancouver');
    studentToken = await tokenFor(t.api, student);
    slot = await f.createSlot(coach.id, t.clock.fromNow(72 * HOUR));
  });

  const notificationsFor = (bookingId: string) =>
    t.prisma.notification.findMany({ where: { bookingId }, orderBy: [{ createdAt: 'asc' }, { recipientId: 'asc' }] });
  const byRecipient = async (bookingId: string, type: string) =>
    Object.fromEntries(
      (await notificationsFor(bookingId)).filter((n) => n.type === type).map((n) => [n.recipientId, n.message]),
    );

  it('creates BOOKING_CONFIRMED for the student and the coach, each in their own time zone', async () => {
    const res = await t.api.post('/bookings', studentToken, { slotId: slot.id });
    expect(res.status).toBe(201);

    // Local time of the slot in a zone, computed independently of the message builder
    // (and of the machine's tz database version: BC's offset rules changed recently).
    const localTime = (timeZone: string) =>
      new Intl.DateTimeFormat('en-CA', { timeZone, hour: 'numeric', minute: '2-digit' })
        .format(slot.startsAt)
        .replace(/\s/g, ' ')
        .replace(/\./g, '\\.');
    expect(localTime('America/Vancouver')).not.toBe(localTime('Europe/Paris'));

    await expect.poll(() => byRecipient(res.body.id, 'BOOKING_CONFIRMED')).toEqual({
      [student.id]: expect.stringMatching(
        new RegExp(`^Your session with Camille Dubois on Thu, Jan 14, ${localTime('America/Vancouver')} .+ is confirmed\\.$`),
      ),
      [coach.id]: expect.stringMatching(
        new RegExp(`^Your session with Ben Wong on Thu, Jan 14, ${localTime('Europe/Paris')} .+ is confirmed\\.$`),
      ),
    });

    const listed = await t.api.get('/notifications', studentToken);
    expect(listed.status).toBe(200);
    expect(listed.body).toEqual([expect.objectContaining({ type: 'BOOKING_CONFIRMED', bookingId: res.body.id, readAt: null })]);
  });

  it('creates BOOKING_CANCELLED for the student and the coach on cancellation', async () => {
    const booked = await t.api.post('/bookings', studentToken, { slotId: slot.id });

    const cancelled = await t.api.post(`/bookings/${booked.body.id}/cancel`, studentToken);

    expect(cancelled.status).toBe(200);
    await expect.poll(async () => Object.keys(await byRecipient(booked.body.id, 'BOOKING_CANCELLED')).sort()).toEqual(
      [student.id, coach.id].sort(),
    );
    const coachList = await t.api.get('/notifications', await tokenFor(t.api, coach));
    expect(coachList.body.map((n: { type: string }) => n.type)).toEqual(['BOOKING_CANCELLED', 'BOOKING_CONFIRMED']);
  });

  it('creates no notification when the booking is rejected', async () => {
    await f.createBooking(student.id, slot);
    const other = await f.createStudent('ACTIVE', 'Other');

    const res = await t.api.post('/bookings', await tokenFor(t.api, other), { slotId: slot.id });

    expect(res.status).toBe(409);
    expect(await t.prisma.notification.count()).toBe(0);
  });
});
