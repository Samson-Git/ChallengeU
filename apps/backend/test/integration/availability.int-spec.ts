import type { User } from '@prisma/client';
import { createTestApp, expectError, factories, HOUR, MINUTE, resetDatabase, tokenFor, type TestApp } from './support';

describe('Availability (rules 1 and 2)', () => {
  let t: TestApp;
  let f: ReturnType<typeof factories>;
  let coach: User;
  let coachToken: string;

  beforeAll(async () => {
    t = await createTestApp();
    f = factories(t.prisma, t.clock);
  });
  afterAll(() => t.app.close());

  beforeEach(async () => {
    t.clock.reset();
    await resetDatabase(t.prisma);
    coach = await f.createCoach();
    coachToken = await tokenFor(t.api, coach);
  });

  const publish = (startsAt: Date, durationMinutes: number, token = coachToken) =>
    t.api.post('/availability', token, { startsAt: startsAt.toISOString(), durationMinutes });
  const coachSlots = () => t.prisma.availabilitySlot.findMany({ where: { coachId: coach.id }, orderBy: { startsAt: 'asc' } });

  describe('rule 1: a slot lasts exactly 30 or 60 minutes and starts in the future', () => {
    it.each([30, 60])('publishes a %i-minute slot (201)', async (minutes) => {
      const startsAt = t.clock.fromNow(48 * HOUR);

      const res = await publish(startsAt, minutes);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject({
        coachId: coach.id,
        startsAt: startsAt.toISOString(),
        endsAt: new Date(startsAt.getTime() + minutes * MINUTE).toISOString(),
        durationMinutes: minutes,
        isBooked: false,
        isBookable: true,
      });
      expect(await coachSlots()).toHaveLength(1);
    });

    it('rejects a 45-minute slot (400 VALIDATION_FAILED)', async () => {
      const res = await publish(t.clock.fromNow(48 * HOUR), 45);

      expectError(res, 400, 'VALIDATION_FAILED');
      expect(await coachSlots()).toHaveLength(0);
    });

    it('rejects a slot starting in the past (422 SLOT_IN_PAST)', async () => {
      const res = await publish(t.clock.fromNow(-HOUR), 30);

      expectError(res, 422, 'SLOT_IN_PAST');
      expect(await coachSlots()).toHaveLength(0);
    });
  });

  describe("rule 2: a coach's slots never overlap (half-open intervals)", () => {
    it('rejects an overlapping slot (409 SLOT_OVERLAP)', async () => {
      const startsAt = t.clock.fromNow(48 * HOUR);
      await f.createSlot(coach.id, startsAt, 60);

      const res = await publish(new Date(startsAt.getTime() + 30 * MINUTE), 30);

      expectError(res, 409, 'SLOT_OVERLAP');
      expect(await coachSlots()).toHaveLength(1);
    });

    it('accepts a consecutive slot: end == next start (201)', async () => {
      const startsAt = t.clock.fromNow(48 * HOUR);
      await f.createSlot(coach.id, startsAt, 30);

      const res = await publish(new Date(startsAt.getTime() + 30 * MINUTE), 30);

      expect(res.status).toBe(201);
      expect(await coachSlots()).toHaveLength(2);
    });

    it("does not compare against another coach's slots", async () => {
      const startsAt = t.clock.fromNow(48 * HOUR);
      const otherCoach = await f.createCoach('Other Coach');
      await f.createSlot(otherCoach.id, startsAt, 30);

      expect((await publish(startsAt, 30)).status).toBe(201);
    });
  });

  it('forbids a student from publishing (403 FORBIDDEN)', async () => {
    const student = await f.createStudent();

    const res = await publish(t.clock.fromNow(48 * HOUR), 30, await tokenFor(t.api, student));

    expectError(res, 403, 'FORBIDDEN');
    expect(await t.prisma.availabilitySlot.count()).toBe(0);
  });
});
