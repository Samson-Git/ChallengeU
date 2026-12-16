import { useMemo, useState } from 'react';
import type { SlotDto } from '@challengeu/contracts';
import { useAuth } from '../../../shared/auth';
import { dayKey, formatTimeRange, getCurrentWeekStart, getWeekRange } from '../../../shared/time';
import { Badge, EmptyState, ErrorAlert, PageHeader, Spinner, WeekCalendar, WeekNavigator } from '../../../shared/ui';
import { PublishSlotForm } from '../components/publish-slot-form';
import { useMySlots } from '../hooks';

/** Booked / free come from the backend flags; "Past" = neither booked nor bookable. */
function slotBadge(slot: SlotDto) {
  if (slot.isBooked) return <Badge tone="warning">Booked</Badge>;
  return slot.isBookable ? <Badge tone="success">Free</Badge> : <Badge>Past</Badge>;
}

export function CoachAvailabilityPage() {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? 'UTC';
  const [weekStart, setWeekStart] = useState(() => getCurrentWeekStart(timeZone));
  const range = useMemo(() => getWeekRange(weekStart, timeZone), [weekStart, timeZone]);
  const slots = useMySlots(user?.id ?? '', range);

  return (
    <>
      <PageHeader title="My availability" description={`Times shown in ${timeZone}`} />
      <PublishSlotForm timeZone={timeZone} />

      <WeekNavigator weekStart={weekStart} timeZone={timeZone} onChange={setWeekStart} />
      {slots.isPending && <Spinner label="Loading your slots" />}
      <ErrorAlert error={slots.error} title="Could not load your slots" />
      {slots.data?.length === 0 && <EmptyState title="No slots this week" description="Publish one with the form above." />}
      {slots.data && slots.data.length > 0 && (
        <WeekCalendar
          weekStart={weekStart}
          today={dayKey(new Date().toISOString(), timeZone)}
          items={slots.data}
          getItemDay={(slot) => dayKey(slot.startsAt, timeZone)}
          renderDay={(daySlots) => (
            <ul className="flex flex-col gap-1.5">
              {daySlots.map((slot) => (
                <li key={slot.id} className="flex items-center justify-between gap-1 rounded-md bg-slate-50 px-2 py-1 text-xs">
                  <span>{formatTimeRange(slot.startsAt, slot.endsAt, timeZone)}</span>
                  {slotBadge(slot)}
                </li>
              ))}
            </ul>
          )}
        />
      )}
    </>
  );
}
