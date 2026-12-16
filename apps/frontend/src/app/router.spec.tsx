import { screen } from '@testing-library/react';
import { renderWithProviders, testUsers } from '../testing/render';
import { AppRoutes } from './router';

vi.mock('../features/auth/api', () => ({ fetchDemoAccounts: vi.fn().mockResolvedValue([]) }));
// Pages under test fetch data: keep them away from the network.
vi.mock('../features/bookings/api', () => ({
  fetchCoaches: vi.fn().mockResolvedValue([]),
  fetchCoachSlots: vi.fn().mockResolvedValue([]),
  fetchEligibility: vi.fn().mockResolvedValue({ canBook: true, reason: null, upcomingCount: 0, maxUpcoming: 3 }),
  fetchMyBookings: vi.fn().mockResolvedValue([]),
  createBooking: vi.fn(),
  cancelBooking: vi.fn(),
}));
vi.mock('../features/availability/api', () => ({ fetchMySlots: vi.fn().mockResolvedValue([]), publishSlot: vi.fn() }));
vi.mock('../features/enrollment/api', () => ({
  fetchStudents: vi.fn().mockResolvedValue([]),
  registerStudent: vi.fn(),
  updateStudentStatus: vi.fn(),
}));
vi.mock('../features/notifications/api', () => ({ fetchNotifications: vi.fn().mockResolvedValue([]) }));

describe('AppRoutes', () => {
  it('sends a logged-out visitor to the login page', async () => {
    renderWithProviders(<AppRoutes />, { route: '/book' });

    expect(await screen.findByRole('heading', { name: 'ChallengeU', level: 1 })).toBeInTheDocument();
    expect(screen.getByLabelText('Or log in with an email')).toBeInTheDocument();
  });

  it.each([
    ['student', testUsers.student, 'Book a session'],
    ['coach', testUsers.coach, 'My availability'],
    ['enrollment staff', testUsers.staff, 'Students'],
  ] as const)('redirects / to the home page of a %s', async (_who, user, heading) => {
    renderWithProviders(<AppRoutes />, { route: '/', user });

    expect(await screen.findByRole('heading', { name: heading, level: 1 })).toBeInTheDocument();
  });

  it("sends a user away from another role's page to their own home", async () => {
    renderWithProviders(<AppRoutes />, { route: '/enrollment', user: testUsers.student });

    expect(await screen.findByRole('heading', { name: 'Book a session', level: 1 })).toBeInTheDocument();
  });

  it('shows the role-based navigation and the user identity', async () => {
    renderWithProviders(<AppRoutes />, { route: '/coach/availability', user: testUsers.coach });

    const nav = await screen.findByRole('navigation', { name: 'Main' });
    expect(nav).toHaveTextContent('My availability');
    expect(nav).not.toHaveTextContent('Book a session');
    expect(screen.getByText('Sophie Tremblay')).toBeInTheDocument();
    expect(screen.getByText('America/Toronto')).toBeInTheDocument();
  });
});
