import { useAuth } from '../../../shared/auth';
import { EmptyState, ErrorAlert, PageHeader, Spinner } from '../../../shared/ui';
import { BookingRow } from '../components/booking-row';
import { useMyBookings } from '../hooks';

/** A coach's upcoming booked sessions (read-only). */
export function CoachSessionsPage() {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? 'UTC';
  const upcoming = useMyBookings('upcoming');

  return (
    <>
      <PageHeader title="My sessions" description={`Upcoming sessions booked on your slots · times shown in ${timeZone}`} />
      {upcoming.isPending && <Spinner label="Loading your sessions" />}
      <ErrorAlert error={upcoming.error} title="Could not load your sessions" />
      {upcoming.data?.length === 0 && <EmptyState title="No upcoming sessions" description="Students have not booked your slots yet." />}
      <ul className="flex flex-col gap-3">
        {upcoming.data?.map((booking) => (
          <li key={booking.id}>
            <BookingRow booking={booking} timeZone={timeZone} withLabel="Student:" withName={booking.student.name} />
          </li>
        ))}
      </ul>
    </>
  );
}
