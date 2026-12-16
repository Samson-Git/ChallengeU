import type { User } from '@prisma/client';
import { createTestApp, expectError, factories, resetDatabase, tokenFor, type TestApp } from './support';

describe('Enrollment', () => {
  let t: TestApp;
  let f: ReturnType<typeof factories>;
  let staffToken: string;

  beforeAll(async () => {
    t = await createTestApp();
    f = factories(t.prisma, t.clock);
  });
  afterAll(() => t.app.close());

  beforeEach(async () => {
    t.clock.reset();
    await resetDatabase(t.prisma);
    staffToken = await tokenFor(t.api, await f.createStaff());
  });

  const newStudent = { name: 'Nora Lefebvre', email: 'nora.student@challengeu.test', timezone: 'Europe/Paris' };
  const register = (body: object = newStudent, token = staffToken) => t.api.post('/enrollment/students', token, body);

  it('registers a student (201): STUDENT account + ACTIVE enrollment, who can then log in', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ ...newStudent, status: 'ACTIVE' });
    const user = await t.prisma.user.findUniqueOrThrow({ where: { email: newStudent.email }, include: { enrollment: true } });
    expect(user).toMatchObject({ role: 'STUDENT', enrollment: { status: 'ACTIVE' } });
    expect((await t.api.post('/auth/login', undefined, { email: newStudent.email })).status).toBe(200);
  });

  it('rejects a duplicate email, whatever its case (409 EMAIL_ALREADY_REGISTERED)', async () => {
    await register();

    expectError(await register(newStudent), 409, 'EMAIL_ALREADY_REGISTERED');
    expectError(await register({ ...newStudent, email: newStudent.email.toUpperCase() }), 409, 'EMAIL_ALREADY_REGISTERED');
    expect(await t.prisma.user.count({ where: { role: 'STUDENT' } })).toBe(1);
  });

  it('rejects an unsupported time zone (400 VALIDATION_FAILED)', async () => {
    expectError(await register({ ...newStudent, timezone: 'Asia/Tokyo' }), 400, 'VALIDATION_FAILED');
  });

  it('suspends then reactivates a student', async () => {
    const student = await f.createStudent();
    const path = `/enrollment/students/${student.id}/status`;

    const suspended = await t.api.patch(path, staffToken, { status: 'SUSPENDED' });
    const afterSuspend = await t.prisma.enrollment.findUniqueOrThrow({ where: { studentId: student.id } });
    const reactivated = await t.api.patch(path, staffToken, { status: 'ACTIVE' });
    const afterReactivate = await t.prisma.enrollment.findUniqueOrThrow({ where: { studentId: student.id } });

    expect([suspended.status, suspended.body.status]).toEqual([200, 'SUSPENDED']);
    expect(afterSuspend.status).toBe('SUSPENDED');
    expect([reactivated.status, reactivated.body.status]).toEqual([200, 'ACTIVE']);
    expect(afterReactivate.status).toBe('ACTIVE');
  });

  it('returns 404 STUDENT_NOT_FOUND for an unknown student', async () => {
    const res = await t.api.patch(`/enrollment/students/${crypto.randomUUID()}/status`, staffToken, { status: 'SUSPENDED' });

    expectError(res, 404, 'STUDENT_NOT_FOUND');
  });

  it('lists students for staff', async () => {
    await f.createStudent('ACTIVE', 'Zoe');
    await f.createStudent('SUSPENDED', 'Adam');

    const res = await t.api.get('/enrollment/students', staffToken);

    expect(res.status).toBe(200);
    expect(res.body.map((s: { name: string; status: string }) => [s.name, s.status])).toEqual([
      ['Adam', 'SUSPENDED'],
      ['Zoe', 'ACTIVE'],
    ]);
  });

  describe('non-staff users are forbidden (403 FORBIDDEN)', () => {
    let coach: User;
    let student: User;

    beforeEach(async () => {
      coach = await f.createCoach();
      student = await f.createStudent();
    });

    it.each(['coach', 'student'] as const)('as a %s', async (who) => {
      const token = await tokenFor(t.api, who === 'coach' ? coach : student);

      expectError(await t.api.get('/enrollment/students', token), 403, 'FORBIDDEN');
      expectError(await register(newStudent, token), 403, 'FORBIDDEN');
      expectError(
        await t.api.patch(`/enrollment/students/${student.id}/status`, token, { status: 'SUSPENDED' }),
        403,
        'FORBIDDEN',
      );
      expect((await t.prisma.enrollment.findUniqueOrThrow({ where: { studentId: student.id } })).status).toBe('ACTIVE');
    });
  });
});
