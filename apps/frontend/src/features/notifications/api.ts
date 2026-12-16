import type { NotificationDto } from '@challengeu/contracts';
import { apiFetch } from '../../shared/api';

export const fetchNotifications = () => apiFetch<NotificationDto[]>('/notifications');
