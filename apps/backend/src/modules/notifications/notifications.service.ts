import { Injectable } from '@nestjs/common';
import type { Notification } from './notification';
import { NotificationsRepository } from './notifications.repository';

export const MAX_NOTIFICATIONS_LISTED = 50;

@Injectable()
export class NotificationsService {
  constructor(private readonly notifications: NotificationsRepository) {}

  /** The user's latest in-app notifications, newest first. */
  listForUser(userId: string): Promise<Notification[]> {
    return this.notifications.listForRecipient(userId, MAX_NOTIFICATIONS_LISTED);
  }
}
