import type { AvailabilitySlot, User } from '@prisma/client';
import { createTestApp, expectError, factories, HOUR, resetDatabase, tokenFor, type TestApp } from './support';

describe('Bookings (rules 3, 4 and 5)', () => {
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
    coach = await f.createCoach();
    student = await f.createStudent();
    studentToken = await tokenFor(t.api, student);
    slot = await f.createSlot(coach.id, t.clock.fromNow(48 * HOUR));
  });

  const book = (slotId: string, token = studentToken) => t.api.post('/bookings', token, { slotId });
  /** `count` future slots of the coach, one hour apart, starting 3 days ahead. */
  const futureSlots = (count: number) =>
    Promise.all(Array.from({ length: count }, (_, i) => f.createSlot(coach.id, t.clock.fromNow((72 + i) * HOUR))));
  const activeBookingsOf = (studentId: string) => t.prisma.booking.count({ where: { studentId, status: 'ACTIVE' } });

  describe('rule 3: one student + one slot, at most one ACTIVE booking per slot', () => {
    it('books an available slot (201) and stores an ACTIVE booking snapshotting the slot', async () => {
      const res = await book(slot.id);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        status: 'ACTIVE',
        startsAt: slot.startsAt.toISOString(),
        coach: { id: coach.id, name: coach.name },
        student: { id: student.id, name: student.name },
        cancelledAt: null,
        canCancel: true,
      });
      const row = await t.prisma.booking.findUniqueOrThrow({ where: { id: res.body.id } });
      expect(row).toMatchObject({
        status: 'ACTIVE',
        slotId: slot.id,
        activeSlotId: slot.id,
        studentId: student.id,
        coachId: coach.id,
        startsAt: slot.startsAt,
        endsAt: slot.endsAt,
      });
    });

    it('rejects another student on the same slot (409 SLOT_ALREADY_BOOKED)', async () => {
      await f.createBooking(student.id, slot);
      const other = await f.createStudent('ACTIVE', 'Other Student');

      const res = await book(slot.id, await tokenFor(t.api, other));

      expectError(res, 409, 'SLOT_ALREADY_BOOKED');
      expect(await t.prisma.booking.count({ where: { slotId: slot.id } })).toBe(1);
    });

    it('rejects the same student booking the same slot again (409 SLOT_ALREADY_BOOKED)', async () => {
      expect((await book(slot.id)).status).toBe(201);

      const res = await book(slot.id);

      expectError(res, 409, 'SLOT_ALREADY_BOOKED');
      expect(await activeBookingsOf(student.id)).toBe(1);
    });

    it('returns 404 SLOT_NOT_FOUND for an unknown slot', async () => {
      expectError(await book(crypto.randomUUID()), 404, 'SLOT_NOT_FOUND');
    });

    it('rejects a slot that has already started (422 SLOT_IN_PAST)', async () => {
      const started = await f.createSlot(coach.id, t.clock.fromNow(-15 * 60_000));

      expectError(await book(started.id), 422, 'SLOT_IN_PAST');
      expect(await activeBookingsOf(student.id)).toBe(0);
    });
  });

  describe('rule 4: at most 3 upcoming ACTIVE bookings per student', () => {
    it('rejects a 4th upcoming booking (422 BOOKING_LIMIT_REACHED)', async () => {
      const [a, b, c] = await futureSlots(3);
      for (const s of [a, b, c]) await f.createBooking(student.id, s);

      const res = await book(slot.id);

      expectError(res, 422, 'BOOKING_LIMIT_REACHED');
      expect(await activeBookingsOf(student.id)).toBe(3);
    });

    it('does not count cancelled bookings', async () => {
      const [a, b, c] = await futureSlots(3);
      await f.createBooking(student.id, a);
      await f.createBooking(student.id, b);
      await f.createBooking(student.id, c, 'CANCELLED');

      expect((await book(slot.id)).status).toBe(201);
      expect(await activeBookingsOf(student.id)).toBe(3);
    });

    it('does not count past bookings', async () => {
      const [a, b] = await futureSlots(2);
      const past = await f.createSlot(coach.id, t.clock.fromNow(-24 * HOUR));
      for (const s of [a, b, past]) await f.createBooking(student.id, s);

      expect((await book(slot.id)).status).toBe(201);
    });

    it('reports the limit through GET /bookings/eligibility', async () => {
      for (const s of await futureSlots(3)) await f.createBooking(student.id, s);

      const res = await t.api.get('/bookings/eligibility', studentToken);

      expect(res.status).toBe(200);
      expect(res.body).toEqual({ canBook: false, reason: 'BOOKING_LIMIT_REACHED', upcomingCount: 3, maxUpcoming: 3 });
    });
  });

  describe('rule 5: only students with an ACTIVE enrollment can book', () => {
    it('rejects a suspended student (403 STUDENT_SUSPENDED)', async () => {
      const suspended = await f.createStudent('SUSPENDED');

      const res = await book(slot.id, await tokenFor(t.api, suspended));

      expectError(res, 403, 'STUDENT_SUSPENDED');
      expect(await t.prisma.booking.count()).toBe(0);
    });

    it('rejects a student with no enrollment (403 STUDENT_NOT_ENROLLED)', async () => {
      const unenrolled = await f.createUnenrolledStudent();

      expectError(await book(slot.id, await tokenFor(t.api, unenrolled)), 403, 'STUDENT_NOT_ENROLLED');
    });

    it('lets a reactivated student book again', async () => {
      const suspended = await f.createStudent('SUSPENDED');
      const token = await tokenFor(t.api, suspended);
      const staffToken = await tokenFor(t.api, await f.createStaff());
      expectError(await book(slot.id, token), 403, 'STUDENT_SUSPENDED');

      const reactivated = await t.api.patch(`/enrollment/students/${suspended.id}/status`, staffToken, { status: 'ACTIVE' });
      const res = await book(slot.id, token);

      expect(reactivated.status).toBe(200);
      expect(res.status).toBe(201);
    });

    it('still lets a suspended student see their sessions (GET /bookings/mine → 200)', async () => {
      const suspended = await f.createStudent('SUSPENDED');
      await f.createBooking(suspended.id, slot);

      const res = await t.api.get('/bookings/mine', await tokenFor(t.api, suspended));

      expect(res.status).toBe(200);
      expect(res.body).toHaveLength(1);
      expect(res.body[0]).toMatchObject({ status: 'ACTIVE', startsAt: slot.startsAt.toISOString() });
    });
  });

  it("lists a coach's bookings on their own slots (GET /bookings/mine as COACH)", async () => {
    await f.createBooking(student.id, slot);

    const res = await t.api.get('/bookings/mine', await tokenFor(t.api, coach));

    expect(res.status).toBe(200);
    expect(res.body).toEqual([expect.objectContaining({ student: { id: student.id, name: student.name }, canCancel: false })]);
  });
});
