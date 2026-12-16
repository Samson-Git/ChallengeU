import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router-dom';
import type { DemoAccountDto } from '@challengeu/contracts';
import { renderWithProviders, testUsers } from '../../../testing/render';
import { fetchDemoAccounts } from '../api';
import { LoginPage } from './login-page';

vi.mock('../api', () => ({ fetchDemoAccounts: vi.fn() }));

const accounts: DemoAccountDto[] = [
  { email: 'alice.student@challengeu.test', name: 'Alice Martin', role: 'STUDENT', timezone: 'America/Toronto' },
  { email: 'sophie.coach@challengeu.test', name: 'Sophie Tremblay', role: 'COACH', timezone: 'America/Toronto' },
  { email: 'emma.enrollment@challengeu.test', name: 'Emma Gagnon', role: 'ENROLLMENT_STAFF', timezone: 'America/Toronto' },
];

function renderLogin(login = vi.fn()) {
  return renderWithProviders(
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/book" element={<p>Student home</p>} />
      <Route path="/coach/availability" element={<p>Coach home</p>} />
    </Routes>,
    { route: '/login', auth: { login } },
  );
}

describe('LoginPage', () => {
  // Braces matter: a function returned from beforeEach is run by Vitest as a cleanup.
  beforeEach(() => {
    vi.mocked(fetchDemoAccounts).mockResolvedValue(accounts);
  });

  it('lists the demo accounts grouped by role', async () => {
    renderLogin();

    const students = await screen.findByRole('region', { name: 'Students' });
    expect(within(students).getByRole('button', { name: 'Log in as Alice Martin' })).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Coaches' })).getByText('sophie.coach@challengeu.test')).toBeInTheDocument();
    expect(within(screen.getByRole('region', { name: 'Enrollment team' })).getByText('Emma Gagnon')).toBeInTheDocument();
  });

  it('logs in on click and redirects by role', async () => {
    const login = vi.fn().mockResolvedValue(testUsers.coach);
    renderLogin(login);

    await userEvent.click(await screen.findByRole('button', { name: 'Log in as Sophie Tremblay' }));

    expect(login).toHaveBeenCalledWith('sophie.coach@challengeu.test');
    expect(await screen.findByText('Coach home')).toBeInTheDocument();
  });

  it('logs in with a typed email', async () => {
    const login = vi.fn().mockResolvedValue(testUsers.student);
    renderLogin(login);

    await userEvent.type(screen.getByLabelText('Or log in with an email'), 'alice.student@challengeu.test');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));

    expect(login).toHaveBeenCalledWith('alice.student@challengeu.test');
    expect(await screen.findByText('Student home')).toBeInTheDocument();
  });

  it('shows an error when the demo accounts cannot be loaded', async () => {
    vi.mocked(fetchDemoAccounts).mockRejectedValue(new Error('down'));
    renderLogin();

    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load the demo accounts');
  });
});
