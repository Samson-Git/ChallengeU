import type { ReactNode } from 'react';
import type { BookingDto } from '@challengeu/contracts';
import { formatDateTime, formatClock, minutesBetween } from '../../../shared/time';
import { Card } from '../../../shared/ui';

interface BookingRowProps {
  booking: BookingDto;
  timeZone: string;
  /** The other person: the coach for a student, the student for a coach. */
  withLabel: string;
  withName: string;
  badge?: ReactNode;
  actions?: ReactNode;
}

export function BookingRow({ booking, timeZone, withLabel, withName, badge, actions }: BookingRowProps) {
  return (
    <Card className="flex flex-wrap items-center justify-between gap-3">
      <div>
        <p className="font-medium text-slate-900">
          {formatDateTime(booking.startsAt, timeZone)}–{formatClock(booking.endsAt, timeZone)} {badge}
        </p>
        <p className="text-sm text-slate-600">
          {withLabel} {withName} · {minutesBetween(booking.startsAt, booking.endsAt)} min
        </p>
      </div>
      {actions && <div className="flex flex-col items-end gap-1">{actions}</div>}
    </Card>
  );
}
