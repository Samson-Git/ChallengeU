import type { NotificationType } from '@challengeu/contracts';

export interface Notification {
  id: string;
  recipientId: string;
  type: NotificationType;
  message: string;
  bookingId: string | null;
  createdAt: Date;
  readAt: Date | null;
}
