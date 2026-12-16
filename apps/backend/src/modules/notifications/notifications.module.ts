import { Module } from '@nestjs/common';
import { UsersModule } from '../users';
import { BookingNotificationsListener } from './booking-notifications.listener';
import { InAppChannel } from './channels/in-app.channel';
import { NOTIFICATION_CHANNELS, type NotificationChannel } from './channels/notification-channel';
import { NotificationsController } from './notifications.controller';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';

/**
 * Owns `notifications`. Knows bookings only through bookings/booking.events.ts.
 *
 * Adding SMS or email = a new NotificationChannel implementation + one entry in the
 * NOTIFICATION_CHANNELS factory below. The bookings module is untouched.
 *
 * Delivery is at-most-once: events are emitted in-process after the booking commits, so a crash
 * between commit and delivery loses the notification. Next step: a transactional outbox.
 */
@Module({
  imports: [UsersModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsRepository,
    NotificationsService,
    InAppChannel,
    {
      provide: NOTIFICATION_CHANNELS,
      useFactory: (inApp: InAppChannel): NotificationChannel[] => [inApp],
      inject: [InAppChannel],
    },
    BookingNotificationsListener,
  ],
})
export class NotificationsModule {}
