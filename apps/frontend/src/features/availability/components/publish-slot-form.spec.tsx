import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { CurrentUserDto } from '@challengeu/contracts';
import { ApiError } from '../../../shared/api';
import { renderWithProviders, testUsers } from '../../../testing/render';
import * as api from '../api';
import { PublishSlotForm } from './publish-slot-form';

vi.mock('../api');

const parisCoach: CurrentUserDto = { ...testUsers.coach, timezone: 'Europe/Paris' };
const renderForm = () => renderWithProviders(<PublishSlotForm timeZone="Europe/Paris" />, { user: parisCoach });

async function fillAndSubmit(date: string, time: string, duration: string) {
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: date } });
  await userEvent.selectOptions(screen.getByLabelText('Start time'), time);
  await userEvent.selectOptions(screen.getByLabelText('Duration'), duration);
  await userEvent.click(screen.getByRole('button', { name: 'Publish' }));
}

describe('PublishSlotForm', () => {
  it('converts 09:00 Europe/Paris on the chosen date to UTC and posts { startsAt, durationMinutes }', async () => {
    vi.mocked(api.publishSlot).mockResolvedValue({
      id: 's1',
      coachId: parisCoach.id,
      startsAt: '2027-07-15T07:00:00.000Z',
      endsAt: '2027-07-15T08:00:00.000Z',
      durationMinutes: 60,
      isBooked: false,
      isBookable: true,
    });
    renderForm();

    await fillAndSubmit('2027-07-15', '09:00', '60');

    // July: Paris is UTC+2, so 09:00 local = 07:00Z.
    expect(api.publishSlot).toHaveBeenCalledOnce();
    expect(api.publishSlot).toHaveBeenCalledWith({ startsAt: '2027-07-15T07:00:00.000Z', durationMinutes: 60 });
    expect(await screen.findByText('Slot published: Thu Jul 15, 09:00–10:00.')).toBeInTheDocument();
  });

  it('uses the winter offset in January (UTC+1)', async () => {
    vi.mocked(api.publishSlot).mockResolvedValue({
      id: 's2',
      coachId: parisCoach.id,
      startsAt: '2027-01-14T08:00:00.000Z',
      endsAt: '2027-01-14T08:30:00.000Z',
      durationMinutes: 30,
      isBooked: false,
      isBookable: true,
    });
    renderForm();

    await fillAndSubmit('2027-01-14', '09:00', '30');

    expect(api.publishSlot).toHaveBeenCalledWith({ startsAt: '2027-01-14T08:00:00.000Z', durationMinutes: 30 });
  });

  it('offers start times every 30 minutes from 07:00 to 20:00', () => {
    renderForm();

    const options = Array.from((screen.getByLabelText('Start time') as HTMLSelectElement).options).map((o) => o.value);
    expect(options).toHaveLength(27);
    expect([options[0], options[1], options.at(-1)]).toEqual(['07:00', '07:30', '20:00']);
  });

  it('shows the error by code (SLOT_OVERLAP)', async () => {
    vi.mocked(api.publishSlot).mockRejectedValue(new ApiError(409, 'SLOT_OVERLAP', 'raw server message'));
    renderForm();

    await fillAndSubmit('2027-07-15', '09:00', '30');

    expect(await screen.findByRole('alert')).toHaveTextContent('This slot overlaps one of your existing slots.');
  });
});
