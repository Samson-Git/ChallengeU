import type { NotificationType } from '@challengeu/contracts';

export interface OutgoingNotification {
  recipientId: string;
  type: NotificationType;
  message: string;
  bookingId: string | null;
}

/** A way of reaching a user. Only IN_APP exists today; SMS and EMAIL are planned. */
export interface NotificationChannel {
  readonly name: 'IN_APP' | 'SMS' | 'EMAIL';
  send(notification: OutgoingNotification): Promise<void>;
}

export const NOTIFICATION_CHANNELS = Symbol('NOTIFICATION_CHANNELS');
