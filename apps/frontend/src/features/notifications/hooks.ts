import { useQuery } from '@tanstack/react-query';
import { sharedQueryKeys } from '../../shared/api';
import { fetchNotifications } from './api';

/** Polled every 15 s; booking and cancelling also invalidate this key right away. */
export const useNotifications = () =>
  useQuery({ queryKey: sharedQueryKeys.notifications, queryFn: fetchNotifications, refetchInterval: 15_000 });
