import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ApiError } from '../../../shared/api';
import { renderWithProviders, testUsers } from '../../../testing/render';
import * as api from '../api';
import { booking } from '../test-data';
import { MySessionsPage } from './my-sessions-page';

vi.mock('../api');

const cancellable = booking('b-later', '2027-01-20T14:00:00.000Z', { canCancel: true });
const tooLate = booking('b-soon', '2027-01-12T14:00:00.000Z', { canCancel: false });

const renderPage = () => renderWithProviders(<MySessionsPage />, { user: testUsers.student });
const rowOf = async (text: RegExp) => (await screen.findByText(text)).closest('li') as HTMLElement;

describe('MySessionsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks(); // "not called" assertions must not see calls from a previous test
    vi.mocked(api.fetchMyBookings).mockImplementation(async (scope) =>
      scope === 'upcoming'
        ? [tooLate, cancellable]
        : [cancellable, tooLate, booking('b-cancelled', '2027-01-05T14:00:00.000Z', { status: 'CANCELLED', canCancel: false })],
    );
  });

  it('lists upcoming sessions in the student time zone with the coach and duration', async () => {
    renderPage();

    // 14:00Z on Jan 12 = 9:00 AM in Toronto
    expect(await screen.findByText(/Tue, Jan 12, 9:00 AM–09:30/)).toBeInTheDocument();
    expect(screen.getAllByText('with Sophie Tremblay · 30 min')).toHaveLength(2);
  });

  it('disables "Cancel session" when canCancel is false, with the 24h hint', async () => {
    renderPage();

    const row = await rowOf(/Jan 12/);
    expect(within(row).getByRole('button', { name: 'Cancel session' })).toBeDisabled();
    expect(within(row).getByText('Cancellation closes 24 hours before the session')).toBeInTheDocument();
    expect(within(await rowOf(/Jan 20/)).getByRole('button', { name: 'Cancel session' })).toBeEnabled();
  });

  it('cancels after the confirmation step and calls the API', async () => {
    vi.mocked(api.cancelBooking).mockResolvedValue({ ...cancellable, status: 'CANCELLED', canCancel: false });
    renderPage();
    const row = await rowOf(/Jan 20/);

    await userEvent.click(within(row).getByRole('button', { name: 'Cancel session' }));
    expect(api.cancelBooking).not.toHaveBeenCalled();
    expect(within(row).getByText('Cancel this session?')).toBeInTheDocument();
    await userEvent.click(within(row).getByRole('button', { name: 'Yes, cancel' }));

    expect(api.cancelBooking).toHaveBeenCalledOnce();
    expect(api.cancelBooking).toHaveBeenCalledWith('b-later');
    expect(await screen.findByText(/^Session cancelled: /)).toBeInTheDocument();
    // The bookings queries are invalidated: the upcoming list is fetched again.
    await waitFor(() => expect(vi.mocked(api.fetchMyBookings).mock.calls.filter(([s]) => s === 'upcoming')).toHaveLength(2));
  });

  it('"Back" closes the confirmation without calling the API', async () => {
    renderPage();
    const row = await rowOf(/Jan 20/);

    await userEvent.click(within(row).getByRole('button', { name: 'Cancel session' }));
    await userEvent.click(within(row).getByRole('button', { name: 'Back' }));

    expect(api.cancelBooking).not.toHaveBeenCalled();
    expect(within(row).queryByText('Cancel this session?')).not.toBeInTheDocument();
    expect(within(row).getByRole('button', { name: 'Cancel session' })).toBeEnabled();
  });

  it('shows the message for the error code when the cancellation fails', async () => {
    vi.mocked(api.cancelBooking).mockRejectedValue(
      new ApiError(422, 'CANCELLATION_TOO_LATE', 'server text, not shown'),
    );
    renderPage();
    const row = await rowOf(/Jan 20/);

    await userEvent.click(within(row).getByRole('button', { name: 'Cancel session' }));
    await userEvent.click(within(row).getByRole('button', { name: 'Yes, cancel' }));

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Could not cancel this session');
    expect(alert).toHaveTextContent('Sessions can only be cancelled at least 24 hours before they start.');
    expect(screen.queryByText(/^Session cancelled: /)).not.toBeInTheDocument();
  });

  it('shows the history with a status badge on demand', async () => {
    renderPage();
    await screen.findByText(/Jan 12/);
    expect(api.fetchMyBookings).not.toHaveBeenCalledWith('all');

    await userEvent.click(screen.getByRole('button', { name: 'Show history' }));

    const history = screen.getByRole('region', { name: 'History' });
    expect(await within(history).findByText('Cancelled')).toBeInTheDocument();
    expect(within(history).getAllByText('Upcoming')).toHaveLength(2);
    expect(within(history).queryByRole('button', { name: 'Cancel session' })).not.toBeInTheDocument();
  });
});
