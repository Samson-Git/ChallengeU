import { useMemo, useState } from 'react';
import type { CoachDto, SlotDto } from '@challengeu/contracts';
import { useAuth } from '../../../shared/auth';
import { dayKey, formatShortDate, formatTimeRange, getCurrentWeekStart, getWeekRange } from '../../../shared/time';
import {
  Button,
  Card,
  EmptyState,
  ErrorAlert,
  PageHeader,
  Spinner,
  SuccessAlert,
  WeekCalendar,
  WeekNavigator,
} from '../../../shared/ui';
import { CoachSelect } from '../components/coach-select';
import { EligibilityBanner } from '../components/eligibility-banner';
import { SlotItem } from '../components/slot-item';
import { useBookSlot, useCoachSlots, useCoaches, useEligibility } from '../hooks';

export function BookSessionPage() {
  const { user } = useAuth();
  const timeZone = user?.timezone ?? 'UTC';

  const coaches = useCoaches();
  const eligibility = useEligibility();
  const [chosenCoachId, setChosenCoachId] = useState<string>();
  const coachId = chosenCoachId ?? coaches.data?.[0]?.id;
  const coach = coaches.data?.find((c) => c.id === coachId);

  const [weekStart, setWeekStart] = useState(() => getCurrentWeekStart(timeZone));
  const range = useMemo(() => getWeekRange(weekStart, timeZone), [weekStart, timeZone]);
  const slots = useCoachSlots(coachId, range);

  const [selected, setSelected] = useState<SlotDto | null>(null);
  const [booked, setBooked] = useState<string | null>(null);
  const bookSlot = useBookSlot();

  const canBook = eligibility.data?.canBook ?? false;

  const select = (slot: SlotDto) => {
    bookSlot.reset();
    setBooked(null);
    setSelected(slot);
  };
  const confirm = (slot: SlotDto) =>
    bookSlot.mutate(slot.id, {
      onSuccess: () => setBooked(describe(slot, coach, timeZone)),
      onSettled: () => setSelected(null),
    });

  return (
    <>
      <PageHeader title="Book a session" description={`Times shown in ${timeZone}`} />

      {eligibility.data && <EligibilityBanner eligibility={eligibility.data} />}
      <ErrorAlert error={eligibility.error} title="Could not check whether you can book" className="mb-4" />

      {coaches.isPending && <Spinner label="Loading coaches" />}
      <ErrorAlert error={coaches.error} title="Could not load the coaches" />
      {coaches.data?.length === 0 && <EmptyState title="No coaches yet" />}
      {coaches.data && coaches.data.length > 0 && (
        <CoachSelect
          coaches={coaches.data}
          value={coachId}
          onChange={(id) => {
            setChosenCoachId(id);
            setSelected(null);
          }}
        />
      )}

      {booked && <SuccessAlert className="mb-4">Session booked: {booked}.</SuccessAlert>}
      <ErrorAlert error={bookSlot.error} title="Could not book this session" className="mb-4" />

      {selected && (
        <Card className="mb-4 flex flex-wrap items-center justify-between gap-3 border-indigo-200">
          <p className="text-sm text-slate-800">Book {describe(selected, coach, timeZone)}?</p>
          <div className="flex gap-2">
            <Button loading={bookSlot.isPending} disabled={!canBook} onClick={() => confirm(selected)}>
              Confirm
            </Button>
            <Button variant="secondary" disabled={bookSlot.isPending} onClick={() => setSelected(null)}>
              Back
            </Button>
          </div>
        </Card>
      )}

      {coachId && (
        <>
          <WeekNavigator
            weekStart={weekStart}
            timeZone={timeZone}
            onChange={(week) => {
              setWeekStart(week);
              setSelected(null);
            }}
          />
          {slots.isPending && <Spinner label="Loading availability" />}
          <ErrorAlert error={slots.error} title="Could not load the availability" />
          {slots.data?.length === 0 && <EmptyState title="No availability this week" description="Try another week or coach." />}
          {slots.data && slots.data.length > 0 && (
            <WeekCalendar
              weekStart={weekStart}
              today={dayKey(new Date().toISOString(), timeZone)}
              items={slots.data}
              getItemDay={(slot) => dayKey(slot.startsAt, timeZone)}
              renderDay={(daySlots) => (
                <ul className="flex flex-col gap-1.5">
                  {daySlots.map((slot) => (
                    <li key={slot.id}>
                      <SlotItem
                        slot={slot}
                        timeZone={timeZone}
                        canBook={canBook}
                        selected={selected?.id === slot.id}
                        onSelect={select}
                      />
                    </li>
                  ))}
                </ul>
              )}
            />
          )}
        </>
      )}
    </>
  );
}

/** "Wed Dec 16, 09:00–09:30 (America/Toronto) with Sophie Tremblay". */
function describe(slot: SlotDto, coach: CoachDto | undefined, timeZone: string): string {
  const when = `${formatShortDate(slot.startsAt, timeZone)}, ${formatTimeRange(slot.startsAt, slot.endsAt, timeZone)} (${timeZone})`;
  return coach ? `${when} with ${coach.name}` : when;
}
