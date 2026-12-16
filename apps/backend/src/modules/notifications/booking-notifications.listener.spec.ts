import type { BookingEvent } from '../bookings/booking.events';
import type { DirectoryUser, UsersService } from '../users';
import { BookingNotificationsListener } from './booking-notifications.listener';
import type { NotificationChannel, OutgoingNotification } from './channels/notification-channel';

const user = (id: string, name: string, role: DirectoryUser['role'], timezone: DirectoryUser['timezone']): DirectoryUser => ({
  id,
  name,
  role,
  timezone,
  email: `${id}@challengeu.test`,
  createdAt: new Date('2026-01-01T00:00:00Z'),
});

const student = user('student-1', 'Ben Wong', 'STUDENT', 'America/Vancouver');
const coach = user('coach-1', 'Camille Dubois', 'COACH', 'Europe/Paris');

const event: BookingEvent = {
  bookingId: 'booking-1',
  studentId: student.id,
  coachId: coach.id,
  startsAt: new Date('2026-07-15T17:00:00Z'),
  endsAt: new Date('2026-07-15T17:30:00Z'),
  occurredAt: new Date('2026-07-10T12:00:00Z'),
};

function fakeChannel(name: NotificationChannel['name']) {
  const sent: OutgoingNotification[] = [];
  const channel: NotificationChannel = { name, send: vi.fn(async (n: OutgoingNotification) => void sent.push(n)) };
  return { channel, sent };
}

function setup(directory: DirectoryUser[] = [student, coach]) {
  const users = {
    findManyByIds: vi.fn(async () => new Map(directory.map((u) => [u.id, u]))),
  } as unknown as UsersService;
  const inApp = fakeChannel('IN_APP');
  const email = fakeChannel('EMAIL');
  const listener = new BookingNotificationsListener(users, [inApp.channel, email.channel]);
  return { listener, inApp, email };
}

describe('BookingNotificationsListener', () => {
  it('sends one notification per recipient through every channel', async () => {
    const { listener, inApp, email } = setup();

    await listener.onBookingCreated(event);

    for (const { sent } of [inApp, email]) {
      expect(sent).toEqual([
        {
          recipientId: student.id,
          type: 'BOOKING_CONFIRMED',
          bookingId: 'booking-1',
          message: 'Your session with Camille Dubois on Wed, Jul 15, 10:00 a.m. PDT is confirmed.',
        },
        {
          recipientId: coach.id,
          type: 'BOOKING_CONFIRMED',
          bookingId: 'booking-1',
          message: 'Your session with Ben Wong on Wed, Jul 15, 7:00 p.m. GMT+2 is confirmed.',
        },
      ]);
    }
  });

  it('sends BOOKING_CANCELLED notifications on cancellation', async () => {
    const { listener, inApp } = setup();

    await listener.onBookingCancelled(event);

    expect(inApp.sent.map((n) => [n.recipientId, n.type])).toEqual([
      [student.id, 'BOOKING_CANCELLED'],
      [coach.id, 'BOOKING_CANCELLED'],
    ]);
    expect(inApp.sent[0].message).toMatch(/has been cancelled\.$/);
  });

  it('keeps delivering through the other channels when one fails', async () => {
    const { listener, inApp, email } = setup();
    vi.mocked(email.channel.send).mockRejectedValue(new Error('SMTP down'));

    await expect(listener.onBookingCreated(event)).resolves.toBeUndefined();
    expect(inApp.sent).toHaveLength(2);
  });
});
