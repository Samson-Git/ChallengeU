import type { NotificationDto } from '@challengeu/contracts';
import type { Notification } from './notification';

export const toNotificationDto = (notification: Notification): NotificationDto => ({
  id: notification.id,
  type: notification.type,
  message: notification.message,
  bookingId: notification.bookingId,
  createdAt: notification.createdAt.toISOString(),
  readAt: notification.readAt?.toISOString() ?? null,
});
