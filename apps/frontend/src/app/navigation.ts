import type { Role } from '@challengeu/contracts';

export interface NavItem {
  to: string;
  label: string;
}

const NOTIFICATIONS: NavItem = { to: '/notifications', label: 'Notifications' };

export const NAVIGATION: Record<Role, NavItem[]> = {
  STUDENT: [{ to: '/book', label: 'Book a session' }, { to: '/sessions', label: 'My sessions' }, NOTIFICATIONS],
  COACH: [
    { to: '/coach/availability', label: 'My availability' },
    { to: '/coach/sessions', label: 'My sessions' },
    NOTIFICATIONS,
  ],
  ENROLLMENT_STAFF: [{ to: '/enrollment', label: 'Students' }, NOTIFICATIONS],
};

export const ROLE_LABEL: Record<Role, string> = {
  STUDENT: 'Student',
  COACH: 'Coach',
  ENROLLMENT_STAFF: 'Enrollment team',
};
