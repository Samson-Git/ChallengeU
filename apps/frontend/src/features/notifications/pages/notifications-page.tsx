import type { NotificationType } from '@challengeu/contracts';
import { useAuth } from '../../../shared/auth';
import { formatDateTime } from '../../../shared/time';
import { Badge, Card, EmptyState, ErrorAlert, PageHeader, Spinner } from '../../../shared/ui';
import { useNotifications } from '../hooks';

const TYPE_BADGE: Record<NotificationType, { label: string; tone: 'success' | 'danger' }> = {
  BOOKING_CONFIRMED: { label: 'Confirmed', tone: 'success' },
  BOOKING_CANCELLED: { label: 'Cancelled', tone: 'danger' },
};

/** In-app notifications, newest first (the API's order). Read tracking is a documented next step. */
export function NotificationsPage() {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? 'UTC';
  const notifications = useNotifications();

  return (
    <>
      <PageHeader title="Notifications" description={`Times shown in ${timeZone}`} />
      {notifications.isPending && <Spinner label="Loading notifications" />}
      <ErrorAlert error={notifications.error} title="Could not load your notifications" />
      {notifications.data?.length === 0 && (
        <EmptyState
          title="No notifications yet"
          description="You will be notified here when a session is booked or cancelled."
        />
      )}
      <ul className="flex flex-col gap-3">
        {notifications.data?.map((notification) => (
          <li key={notification.id}>
            <Card className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <Badge tone={TYPE_BADGE[notification.type].tone}>{TYPE_BADGE[notification.type].label}</Badge>
                <p className="mt-1 text-sm text-slate-800">{notification.message}</p>
              </div>
              <time dateTime={notification.createdAt} className="text-xs text-slate-500">
                {formatDateTime(notification.createdAt, timeZone)}
              </time>
            </Card>
          </li>
        ))}
      </ul>
    </>
  );
}
