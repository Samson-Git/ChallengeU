import type { Role } from '@challengeu/contracts';

/** Where each role lands after login. */
export const HOME_PATH: Record<Role, string> = {
  STUDENT: '/book',
  COACH: '/coach/availability',
  ENROLLMENT_STAFF: '/enrollment',
};
