import type { User } from '@prisma/client';
import { createTestApp, expectError, factories, HOUR, MINUTE, resetDatabase, tokenFor, type TestApp } from './support';

describe('Cancellation (rules 6 and 7)', () => {
  let t: TestApp;
  let f: ReturnType<typeof factories>;
  let coach: User;
  let student: User;
  let studentToken: string;

  beforeAll(async () => {
    t = await createTestApp();
    f = factories(t.prisma, t.clock);
  });
  afterAll(() => t.app.close());

  beforeEach(async () => {
    t.clock.reset();
    await resetDatabase(t.prisma);
    coach = await f.createCoach();
    student = await f.createStudent();
    studentToken = await tokenFor(t.api, student);
  });

  const cancel = (bookingId: string, token = studentToken) => t.api.post(`/bookings/${bookingId}/cancel`, token);
  const bookedSlot = async (startsInMs: number) => {
    const slot = await f.createSlot(coach.id, t.clock.fromNow(startsInMs));
    return { slot, booking: await f.createBooking(student.id, slot) };
  };

  describe('rule 6: cancel only with at least 24h notice', () => {
    it('allows cancelling exactly 24h before the start (200)', async () => {
      const { booking } = await bookedSlot(24 * HOUR);

      const res = await cancel(booking.id);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ id: booking.id, status: 'CANCELLED', canCancel: false });
    });

    it('rejects cancelling 24h minus 1 minute before the start (422 CANCELLATION_TOO_LATE)', async () => {
      const { booking } = await bookedSlot(24 * HOUR - MINUTE);

      const res = await cancel(booking.id);

      expectError(res, 422, 'CANCELLATION_TOO_LATE');
      expect(await t.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).toMatchObject({
        status: 'ACTIVE',
        cancelledAt: null,
      });
    });

    it('exposes canCancel accordingly in GET /bookings/mine', async () => {
      const { booking: early } = await bookedSlot(24 * HOUR);
      const { booking: late } = await bookedSlot(24 * HOUR - MINUTE);

      const res = await t.api.get('/bookings/mine', studentToken);

      const canCancelById = Object.fromEntries(res.body.map((b: { id: string; canCancel: boolean }) => [b.id, b.canCancel]));
      expect(canCancelById).toEqual({ [early.id]: true, [late.id]: false });
    });
  });

  describe('rule 7: cancelling keeps history and frees the slot', () => {
    it('frees the slot: it is bookable again and another student books it (201)', async () => {
      const { slot, booking } = await bookedSlot(72 * HOUR);
      expect((await cancel(booking.id)).status).toBe(200);
      const other = await f.createStudent('ACTIVE', 'Other Student');
      const otherToken = await tokenFor(t.api, other);

      const slots = await t.api.get(
        `/coaches/${coach.id}/slots?from=${t.clock.now().toISOString()}&to=${t.clock.fromNow(7 * 24 * HOUR).toISOString()}`,
        otherToken,
      );
      const rebook = await t.api.post('/bookings', otherToken, { slotId: slot.id });

      expect(slots.body).toEqual([expect.objectContaining({ id: slot.id, isBooked: false, isBookable: true })]);
      expect(rebook.status).toBe(201);
      expect(await t.prisma.booking.findMany({ where: { slotId: slot.id }, orderBy: { createdAt: 'asc' } })).toMatchObject([
        { studentId: student.id, status: 'CANCELLED', activeSlotId: null },
        { studentId: other.id, status: 'ACTIVE', activeSlotId: slot.id },
      ]);
    });

    it('preserves history: scope=all returns the booking CANCELLED with cancelledAt', async () => {
      const { booking } = await bookedSlot(72 * HOUR);
      await cancel(booking.id);

      const upcoming = await t.api.get('/bookings/mine', studentToken);
      const all = await t.api.get('/bookings/mine?scope=all', studentToken);

      expect(upcoming.body).toEqual([]);
      expect(all.body).toEqual([
        expect.objectContaining({ id: booking.id, status: 'CANCELLED', cancelledAt: t.clock.now().toISOString() }),
      ]);
    });
  });

  it("returns 404 BOOKING_NOT_FOUND when cancelling someone else's booking, leaving it untouched", async () => {
    const { booking } = await bookedSlot(72 * HOUR);
    const other = await f.createStudent('ACTIVE', 'Other Student');

    const res = await cancel(booking.id, await tokenFor(t.api, other));

    expectError(res, 404, 'BOOKING_NOT_FOUND');
    expect((await t.prisma.booking.findUniqueOrThrow({ where: { id: booking.id } })).status).toBe('ACTIVE');
  });

  it('returns 404 BOOKING_NOT_FOUND for an unknown booking', async () => {
    expectError(await cancel(crypto.randomUUID()), 404, 'BOOKING_NOT_FOUND');
  });

  it('rejects cancelling twice (409 BOOKING_ALREADY_CANCELLED)', async () => {
    const { booking } = await bookedSlot(72 * HOUR);
    expect((await cancel(booking.id)).status).toBe(200);

    expectError(await cancel(booking.id), 409, 'BOOKING_ALREADY_CANCELLED');
  });
});
