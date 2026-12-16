import { Controller, Get } from '@nestjs/common';
import type { NotificationDto } from '@challengeu/contracts';
import { CurrentUser, type AuthUser } from '../auth';
import { toNotificationDto } from './notifications.mapper';
import { NotificationsService } from './notifications.service';

@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  async list(@CurrentUser() user: AuthUser): Promise<NotificationDto[]> {
    return (await this.notifications.listForUser(user.id)).map(toNotificationDto);
  }
}
