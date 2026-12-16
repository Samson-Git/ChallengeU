import { screen } from '@testing-library/react';
import { renderWithProviders, testUsers } from '../../../testing/render';
import * as api from '../api';
import { NotificationsPage } from './notifications-page';

vi.mock('../api');

describe('NotificationsPage', () => {
  it('shows the empty state', async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValue([]);
    renderWithProviders(<NotificationsPage />, { user: testUsers.student });

    expect(await screen.findByText('No notifications yet')).toBeInTheDocument();
  });

  it('lists notifications in API order with a type badge and the date in the user time zone', async () => {
    vi.mocked(api.fetchNotifications).mockResolvedValue([
      {
        id: 'n2',
        type: 'BOOKING_CANCELLED',
        message: 'Your session with Sophie Tremblay has been cancelled.',
        bookingId: 'b1',
        createdAt: '2027-01-12T15:00:00.000Z',
        readAt: null,
      },
      {
        id: 'n1',
        type: 'BOOKING_CONFIRMED',
        message: 'Your session with Sophie Tremblay is confirmed.',
        bookingId: 'b1',
        createdAt: '2027-01-11T15:00:00.000Z',
        readAt: null,
      },
    ]);
    renderWithProviders(<NotificationsPage />, { user: testUsers.student });

    const items = await screen.findAllByRole('listitem');
    expect(items[0]).toHaveTextContent('Cancelled');
    expect(items[0]).toHaveTextContent('Tue, Jan 12, 10:00 AM'); // 15:00Z in Toronto
    expect(items[1]).toHaveTextContent('Confirmed');
  });
});
