import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../../../shared/api';
import { renderWithProviders, testUsers } from '../../../testing/render';
import * as api from '../api';
import { eligible, slot, sophie, suspended, thisWeekAt } from '../test-data';
import { BookSessionPage } from './book-session-page';

vi.mock('../api');

const wednesday9 = thisWeekAt(2, '09:00');
const slots = [
  slot('slot-free', wednesday9),
  slot('slot-booked', thisWeekAt(2, '09:30'), { isBooked: true, isBookable: false }),
  slot('slot-past', thisWeekAt(0, '09:00'), { isBookable: false }),
];

const renderPage = () => renderWithProviders(<BookSessionPage />, { user: testUsers.student });

describe('BookSessionPage', () => {
  beforeEach(() => {
    vi.mocked(api.fetchCoaches).mockResolvedValue([sophie]);
    vi.mocked(api.fetchCoachSlots).mockResolvedValue(slots);
    vi.mocked(api.fetchEligibility).mockResolvedValue(eligible);
  });

  it("shows the coach's week: bookable slots as buttons, booked and past ones greyed", async () => {
    renderPage();

    expect(await screen.findByRole('button', { name: '09:00–09:30 · 30 min' })).toBeEnabled();
    expect(screen.getByText('Booked')).toBeInTheDocument();
    expect(screen.getByText('Past')).toBeInTheDocument();
    expect(screen.getByText('1/3 upcoming sessions')).toBeInTheDocument();
    expect(screen.getByText('Times shown in America/Toronto')).toBeInTheDocument();
  });

  it('a suspended student sees the banner and disabled slot buttons', async () => {
    vi.mocked(api.fetchEligibility).mockResolvedValue(suspended);
    renderPage();

    expect(
      await screen.findByText('Your access is suspended: you can still see your sessions but cannot book new ones.'),
    ).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: '09:00–09:30 · 30 min' })).toBeDisabled();
  });

  it('shows the limit when 3/3 sessions are booked', async () => {
    vi.mocked(api.fetchEligibility).mockResolvedValue({ canBook: false, reason: 'BOOKING_LIMIT_REACHED', upcomingCount: 3, maxUpcoming: 3 });
    renderPage();

    expect(await screen.findByText(/You have 3\/3 upcoming sessions/)).toBeInTheDocument();
  });

  it('booking requires the confirmation and calls the API once', async () => {
    vi.mocked(api.createBooking).mockResolvedValue({} as never);
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: '09:00–09:30 · 30 min' }));
    expect(api.createBooking).not.toHaveBeenCalled();
    expect(screen.getByText(/^Book .*, 09:00–09:30 \(America\/Toronto\) with Sophie Tremblay\?$/)).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    expect(api.createBooking).toHaveBeenCalledOnce();
    expect(api.createBooking).toHaveBeenCalledWith('slot-free');
    expect(await screen.findByText(/^Session booked: /)).toBeInTheDocument();
  });

  it('"Back" closes the confirmation without booking', async () => {
    renderPage();

    await userEvent.click(await screen.findByRole('button', { name: '09:00–09:30 · 30 min' }));
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));

    expect(screen.queryByRole('button', { name: 'Confirm' })).not.toBeInTheDocument();
    expect(api.createBooking).not.toHaveBeenCalled();
  });

  it('when somebody booked it first: shows the error by code and refetches the slots', async () => {
    vi.mocked(api.createBooking).mockRejectedValue(new ApiError(409, 'SLOT_ALREADY_BOOKED', 'raw server message'));
    renderPage();
    await userEvent.click(await screen.findByRole('button', { name: '09:00–09:30 · 30 min' }));
    const slotFetchesBefore = vi.mocked(api.fetchCoachSlots).mock.calls.length;

    await userEvent.click(screen.getByRole('button', { name: 'Confirm' }));

    const alert = await screen.findByRole('alert');
    expect(within(alert).getByText('Someone just booked this slot. Please pick another one.')).toBeInTheDocument();
    expect(vi.mocked(api.fetchCoachSlots).mock.calls.length).toBeGreaterThan(slotFetchesBefore);
  });

  it('shows the empty state when the coach has no availability this week', async () => {
    vi.mocked(api.fetchCoachSlots).mockResolvedValue([]);
    renderPage();

    expect(await screen.findByText('No availability this week')).toBeInTheDocument();
  });
});
