import { Injectable } from '@nestjs/common';
import type { Notification as NotificationRow } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import type { OutgoingNotification } from './channels/notification-channel';
import type { Notification } from './notification';

const toNotification = (row: NotificationRow): Notification => ({
  id: row.id,
  recipientId: row.recipientId,
  type: row.type,
  message: row.message,
  bookingId: row.bookingId,
  createdAt: row.createdAt,
  readAt: row.readAt,
});

@Injectable()
export class NotificationsRepository {
  constructor(private readonly prisma: PrismaService) {}

  async create(notification: OutgoingNotification): Promise<void> {
    await this.prisma.notification.create({ data: notification });
  }

  /** Newest first. */
  async listForRecipient(recipientId: string, limit: number): Promise<Notification[]> {
    const rows = await this.prisma.notification.findMany({
      where: { recipientId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map(toNotification);
  }
}
