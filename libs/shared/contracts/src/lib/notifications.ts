import type { NotificationType } from './enums';

export interface NotificationDto {
  id: string;
  type: NotificationType;
  message: string;
  bookingId: string | null;
  createdAt: string;
  readAt: string | null;
}
