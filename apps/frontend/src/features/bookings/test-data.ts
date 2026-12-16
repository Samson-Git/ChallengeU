import type { BookingDto, BookingEligibilityDto, CoachDto, SlotDto } from '@challengeu/contracts';
import { addDaysToDate, getCurrentWeekStart, zonedToUtcIso } from '../../shared/time';

export const TZ = 'America/Toronto';
export const sophie: CoachDto = { id: 'coach-sophie', name: 'Sophie Tremblay', timezone: 'America/Toronto' };

/** An instant on a day of the CURRENT week (what the page shows first), at a local time in TZ. */
export const thisWeekAt = (dayOffset: number, time: string): string =>
  zonedToUtcIso(addDaysToDate(getCurrentWeekStart(TZ), dayOffset), time, TZ);

export const slot = (id: string, startsAt: string, overrides: Partial<SlotDto> = {}): SlotDto => ({
  id,
  coachId: sophie.id,
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + 30 * 60_000).toISOString(),
  durationMinutes: 30,
  isBooked: false,
  isBookable: true,
  ...overrides,
});

export const eligible: BookingEligibilityDto = { canBook: true, reason: null, upcomingCount: 1, maxUpcoming: 3 };
export const suspended: BookingEligibilityDto = { canBook: false, reason: 'STUDENT_SUSPENDED', upcomingCount: 1, maxUpcoming: 3 };

export const booking = (id: string, startsAt: string, overrides: Partial<BookingDto> = {}): BookingDto => ({
  id,
  status: 'ACTIVE',
  startsAt,
  endsAt: new Date(Date.parse(startsAt) + 30 * 60_000).toISOString(),
  coach: { id: sophie.id, name: sophie.name },
  student: { id: 'u-student', name: 'Alice Martin' },
  createdAt: '2027-01-01T00:00:00.000Z',
  cancelledAt: null,
  canCancel: true,
  ...overrides,
});
