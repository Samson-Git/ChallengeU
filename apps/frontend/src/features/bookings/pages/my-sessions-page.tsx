import { useState } from 'react';
import type { BookingDto } from '@challengeu/contracts';
import { useAuth } from '../../../shared/auth';
import { formatDateTime } from '../../../shared/time';
import { Badge, Button, ConfirmAction, EmptyState, ErrorAlert, PageHeader, Spinner, SuccessAlert } from '../../../shared/ui';
import { BookingRow } from '../components/booking-row';
import { useCancelBooking, useMyBookings } from '../hooks';

export function MySessionsPage() {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? 'UTC';
  const upcoming = useMyBookings('upcoming');
  const [showHistory, setShowHistory] = useState(false);
  const history = useMyBookings('all', { enabled: showHistory });
  const cancel = useCancelBooking();
  const [cancelled, setCancelled] = useState<string | null>(null);

  const upcomingIds = new Set(upcoming.data?.map((b) => b.id));
  const statusBadge = (booking: BookingDto) =>
    booking.status === 'CANCELLED' ? (
      <Badge tone="danger">Cancelled</Badge>
    ) : upcomingIds.has(booking.id) ? (
      <Badge tone="info">Upcoming</Badge>
    ) : (
      <Badge>Past</Badge>
    );

  return (
    <>
      <PageHeader title="My sessions" description={`Times shown in ${timeZone}`} />

      {cancelled && <SuccessAlert className="mb-4">Session cancelled: {cancelled}.</SuccessAlert>}
      <ErrorAlert error={cancel.error} title="Could not cancel this session" className="mb-4" />

      <section aria-labelledby="upcoming-heading" className="mb-8">
        <h2 id="upcoming-heading" className="mb-3 text-lg font-semibold text-slate-800">
          Upcoming
        </h2>
        {upcoming.isPending && <Spinner label="Loading your sessions" />}
        <ErrorAlert error={upcoming.error} title="Could not load your sessions" />
        {upcoming.data?.length === 0 && <EmptyState title="No upcoming sessions" description="Book one from the Book a session page." />}
        <ul className="flex flex-col gap-3">
          {upcoming.data?.map((booking) => (
            <li key={booking.id}>
              <BookingRow
                booking={booking}
                timeZone={timeZone}
                withLabel="with"
                withName={booking.coach.name}
                actions={
                  <>
                    <ConfirmAction
                      label="Cancel session"
                      question="Cancel this session?"
                      confirmLabel="Yes, cancel"
                      disabled={!booking.canCancel}
                      loading={cancel.isPending && cancel.variables === booking.id}
                      onConfirm={() => {
                        setCancelled(null);
                        cancel.mutate(booking.id, {
                          onSuccess: () => setCancelled(`${formatDateTime(booking.startsAt, timeZone)} with ${booking.coach.name}`),
                        });
                      }}
                    />
                    {!booking.canCancel && (
                      <p className="text-xs text-slate-500">Cancellation closes 24 hours before the session</p>
                    )}
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="history-heading">
        <div className="mb-3 flex items-center gap-3">
          <h2 id="history-heading" className="text-lg font-semibold text-slate-800">
            History
          </h2>
          <Button variant="secondary" size="sm" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
            {showHistory ? 'Hide history' : 'Show history'}
          </Button>
        </div>
        {showHistory && (
          <>
            {history.isPending && <Spinner label="Loading your history" />}
            <ErrorAlert error={history.error} title="Could not load your history" />
            {history.data?.length === 0 && <EmptyState title="No sessions yet" />}
            <ul className="flex flex-col gap-3">
              {history.data?.map((booking) => (
                <li key={booking.id}>
                  <BookingRow
                    booking={booking}
                    timeZone={timeZone}
                    withLabel="with"
                    withName={booking.coach.name}
                    badge={statusBadge(booking)}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
