import { RegisterStudentRequestSchema } from './enrollment';

describe('RegisterStudentRequestSchema', () => {
  const valid = { name: 'Ada Lovelace', email: 'ada@example.com', timezone: 'Europe/Paris' };

  it('accepts a supported timezone', () => {
    expect(RegisterStudentRequestSchema.safeParse(valid).success).toBe(true);
  });

  it('rejects an unsupported timezone', () => {
    expect(
      RegisterStudentRequestSchema.safeParse({ ...valid, timezone: 'Asia/Tokyo' }).success,
    ).toBe(false);
  });
});
