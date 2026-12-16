import { screen } from '@testing-library/react';
import { renderWithProviders, testUsers } from '../../../testing/render';
import * as api from '../api';
import { booking } from '../test-data';
import { CoachSessionsPage } from './coach-sessions-page';

vi.mock('../api');

describe('CoachSessionsPage', () => {
  it("lists the coach's upcoming sessions with student names, read-only", async () => {
    vi.mocked(api.fetchMyBookings).mockResolvedValue([booking('b1', '2027-01-20T14:00:00.000Z', { canCancel: false })]);
    renderWithProviders(<CoachSessionsPage />, { user: testUsers.coach });

    expect(await screen.findByText('Student: Alice Martin · 30 min')).toBeInTheDocument();
    expect(api.fetchMyBookings).toHaveBeenCalledWith('upcoming');
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });
});
