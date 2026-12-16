import { useState, type FormEvent } from 'react';
import { SLOT_DURATIONS_MINUTES, type SlotDurationMinutes } from '@challengeu/contracts';
import { dayKey, formatShortDate, formatTimeRange, zonedToUtcIso } from '../../../shared/time';
import { Button, Card, ErrorAlert, SuccessAlert } from '../../../shared/ui';
import { usePublishSlot } from '../hooks';

/** "07:00", "07:30", … "20:00". */
const START_TIMES = Array.from({ length: 27 }, (_, i) => {
  const minutes = 7 * 60 + 30 * i;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

const inputClass = 'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm';

/** The coach enters a wall-clock time in THEIR zone; the API receives the UTC instant. */
export function PublishSlotForm({ timeZone }: { timeZone: string }) {
  const today = dayKey(new Date().toISOString(), timeZone);
  const [date, setDate] = useState(today);
  const [time, setTime] = useState('09:00');
  const [durationMinutes, setDurationMinutes] = useState<SlotDurationMinutes>(30);
  const [published, setPublished] = useState<string | null>(null);
  const publish = usePublishSlot();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setPublished(null);
    publish.mutate(
      { startsAt: zonedToUtcIso(date, time, timeZone), durationMinutes },
      {
        onSuccess: (slot) =>
          setPublished(`${formatShortDate(slot.startsAt, timeZone)}, ${formatTimeRange(slot.startsAt, slot.endsAt, timeZone)}`),
      },
    );
  };

  return (
    <Card className="mb-6">
      <h2 className="mb-3 text-lg font-semibold text-slate-800">Publish a slot</h2>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3" aria-label="Publish a slot">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Date
          <input
            type="date"
            required
            min={today}
            value={date}
            onChange={(event) => setDate(event.target.value)}
            className={inputClass}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Start time
          <select value={time} onChange={(event) => setTime(event.target.value)} className={inputClass}>
            {START_TIMES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Duration
          <select
            value={durationMinutes}
            onChange={(event) => setDurationMinutes(Number(event.target.value) as SlotDurationMinutes)}
            className={inputClass}
          >
            {SLOT_DURATIONS_MINUTES.map((minutes) => (
              <option key={minutes} value={minutes}>
                {minutes} min
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" loading={publish.isPending}>
          Publish
        </Button>
      </form>
      <p className="mt-2 text-xs text-slate-500">Times are in your time zone ({timeZone}).</p>
      {published && <SuccessAlert className="mt-3">Slot published: {published}.</SuccessAlert>}
      <ErrorAlert error={publish.error} title="Could not publish this slot" className="mt-3" />
    </Card>
  );
}
