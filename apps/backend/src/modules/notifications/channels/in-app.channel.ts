import { Injectable } from '@nestjs/common';
import { NotificationsRepository } from '../notifications.repository';
import type { NotificationChannel, OutgoingNotification } from './notification-channel';

/** Stores the notification so the user sees it in the app (GET /notifications). */
@Injectable()
export class InAppChannel implements NotificationChannel {
  readonly name = 'IN_APP';

  constructor(private readonly notifications: NotificationsRepository) {}

  send(notification: OutgoingNotification): Promise<void> {
    return this.notifications.create(notification);
  }
}
