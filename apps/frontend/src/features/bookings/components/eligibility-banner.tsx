import type { BookingEligibilityDto } from '@challengeu/contracts';
import { cx } from '../../../shared/ui';

/** What the student may do, as decided by the backend (GET /bookings/eligibility). */
export function EligibilityBanner({ eligibility }: { eligibility: BookingEligibilityDto }) {
  const { reason, upcomingCount, maxUpcoming } = eligibility;
  const message =
    reason === 'STUDENT_SUSPENDED'
      ? 'Your access is suspended: you can still see your sessions but cannot book new ones.'
      : reason === 'STUDENT_NOT_ENROLLED'
        ? 'You are not enrolled: you cannot book sessions.'
        : reason === 'BOOKING_LIMIT_REACHED'
          ? `You have ${upcomingCount}/${maxUpcoming} upcoming sessions. Cancel one to book another.`
          : `${upcomingCount}/${maxUpcoming} upcoming sessions`;

  return (
    <div
      role="status"
      aria-label="Booking eligibility"
      className={cx(
        'mb-4 rounded-md border p-3 text-sm',
        eligibility.canBook ? 'border-slate-200 bg-white text-slate-700' : 'border-amber-200 bg-amber-50 text-amber-900',
      )}
    >
      {message}
    </div>
  );
}
