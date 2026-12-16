import { CreateSlotRequestSchema } from './availability';

describe('CreateSlotRequestSchema', () => {
  const startsAt = '2026-03-01T14:00:00Z';

  it.each([30, 60])('accepts a duration of %i minutes', (durationMinutes) => {
    expect(CreateSlotRequestSchema.safeParse({ startsAt, durationMinutes }).success).toBe(true);
  });

  it('rejects a duration of 45 minutes', () => {
    expect(CreateSlotRequestSchema.safeParse({ startsAt, durationMinutes: 45 }).success).toBe(false);
  });
});
