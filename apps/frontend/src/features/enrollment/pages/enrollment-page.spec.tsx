import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { StudentDto } from '@challengeu/contracts';
import { renderWithProviders, testUsers } from '../../../testing/render';
import { EnrollmentPage } from './enrollment-page';

const ben: StudentDto = {
  id: '0b6a3c0e-6a4e-4b8e-9b7a-1d2c3e4f5a6b',
  name: 'Ben Wong',
  email: 'ben.student@challengeu.test',
  timezone: 'America/Vancouver',
  status: 'ACTIVE',
  enrolledAt: '2026-11-15T12:00:00.000Z',
};

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/** The real api.ts and http client run; only fetch is faked, so the exact HTTP request is checked. */
const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
  const url = String(input);
  const method = init?.method ?? 'GET';
  if (url === '/api/enrollment/students' && method === 'GET') return json(200, [ben]);
  if (url === `/api/enrollment/students/${ben.id}/status` && method === 'PATCH') {
    return json(200, { ...ben, status: 'SUSPENDED' });
  }
  if (url === '/api/enrollment/students' && method === 'POST') {
    return json(409, { statusCode: 409, code: 'EMAIL_ALREADY_REGISTERED', message: 'raw server message' });
  }
  return json(404, { statusCode: 404, code: 'NOT_FOUND', message: url });
});

const renderPage = () => renderWithProviders(<EnrollmentPage />, { user: testUsers.staff });
const benRow = async () => (await screen.findByText('Ben Wong')).closest('tr') as HTMLElement;

describe('EnrollmentPage', () => {
  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    fetchMock.mockClear();
  });

  it('lists the students with their status and enrolled date', async () => {
    renderPage();

    const row = await benRow();
    expect(within(row).getByText('Active')).toBeInTheDocument();
    expect(within(row).getByText('Nov 15, 2026')).toBeInTheDocument();
    expect(within(row).getByText('America/Vancouver')).toBeInTheDocument();
  });

  it('suspends after the confirmation step: PATCH with { status: "SUSPENDED" }', async () => {
    renderPage();
    const row = await benRow();

    await userEvent.click(within(row).getByRole('button', { name: 'Suspend' }));
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);
    expect(within(row).getByText('Suspend Ben Wong?')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Yes, suspend' }));

    const patches = fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH');
    expect(patches).toHaveLength(1);
    expect(patches[0][0]).toBe(`/api/enrollment/students/${ben.id}/status`);
    expect(JSON.parse(String(patches[0][1]?.body))).toEqual({ status: 'SUSPENDED' });
    expect(await screen.findByText('Ben Wong is now suspended.')).toBeInTheDocument();
  });

  it('validates on the client with the contracts schema: no request for an invalid email', async () => {
    renderPage();
    await benRow();

    await userEvent.type(screen.getByLabelText('Name'), 'Nora Lefebvre');
    await userEvent.type(screen.getByLabelText('Email'), 'not-an-email');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(screen.getByText('Enter a valid email.')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([, init]) => init?.method === 'POST')).toBe(false);
  });

  it('shows EMAIL_ALREADY_REGISTERED by code', async () => {
    renderPage();
    await benRow();

    await userEvent.type(screen.getByLabelText('Name'), 'Ben Wong');
    await userEvent.type(screen.getByLabelText('Email'), 'ben.student@challengeu.test');
    await userEvent.click(screen.getByRole('button', { name: 'Register' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('An account already exists with this email.');
  });
});
