import { Inject, Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import type { NotificationType } from '@challengeu/contracts';
// The ONLY thing notifications knows about bookings: its public event contract.
import { BOOKING_CANCELLED, BOOKING_CREATED, type BookingEvent } from '../bookings/booking.events';
import { UsersService } from '../users';
import { buildBookingMessage } from './booking-messages';
import {
  NOTIFICATION_CHANNELS,
  type NotificationChannel,
  type OutgoingNotification,
} from './channels/notification-channel';

/** Rule 8: booking and cancelling notify the student and the coach, through every channel. */
@Injectable()
export class BookingNotificationsListener {
  private readonly logger = new Logger(BookingNotificationsListener.name);

  constructor(
    private readonly users: UsersService,
    @Inject(NOTIFICATION_CHANNELS) private readonly channels: NotificationChannel[],
  ) {}

  @OnEvent(BOOKING_CREATED)
  onBookingCreated(event: BookingEvent): Promise<void> {
    return this.notify('BOOKING_CONFIRMED', event);
  }

  @OnEvent(BOOKING_CANCELLED)
  onBookingCancelled(event: BookingEvent): Promise<void> {
    return this.notify('BOOKING_CANCELLED', event);
  }

  private async notify(type: NotificationType, event: BookingEvent): Promise<void> {
    const users = await this.users.findManyByIds([event.studentId, event.coachId]);
    const student = users.get(event.studentId);
    const coach = users.get(event.coachId);
    if (!student) throw new Error(`Booking ${event.bookingId}: student ${event.studentId} not found`);

    const recipients = [
      { recipient: student, counterpartName: coach?.name ?? 'your coach' },
      ...(coach ? [{ recipient: coach, counterpartName: student.name }] : []),
    ];
    const outgoing: OutgoingNotification[] = recipients.map(({ recipient, counterpartName }) => ({
      recipientId: recipient.id,
      type,
      bookingId: event.bookingId,
      message: buildBookingMessage({
        type,
        counterpartName,
        startsAt: event.startsAt,
        recipientTimeZone: recipient.timezone,
      }),
    }));

    // One failing channel or recipient must not prevent the others.
    const results = await Promise.allSettled(
      outgoing.flatMap((notification) => this.channels.map((channel) => channel.send(notification))),
    );
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.error(`Could not deliver a ${type} notification for booking ${event.bookingId}`, result.reason);
      }
    }
  }
}
