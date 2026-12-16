import type { SlotDto } from '@challengeu/contracts';
import { formatTimeRange } from '../../../shared/time';
import { cx } from '../../../shared/ui';

interface SlotItemProps {
  slot: SlotDto;
  timeZone: string;
  /** False when the student may not book at all (eligibility.canBook). */
  canBook: boolean;
  selected: boolean;
  onSelect: (slot: SlotDto) => void;
}

/** A bookable slot is a button; a booked or past one is greyed out. All flags come from the backend. */
export function SlotItem({ slot, timeZone, canBook, selected, onSelect }: SlotItemProps) {
  const label = `${formatTimeRange(slot.startsAt, slot.endsAt, timeZone)} · ${slot.durationMinutes} min`;

  if (!slot.isBookable) {
    return (
      <div className="rounded-md bg-slate-100 px-2 py-1.5 text-xs text-slate-400">
        <span className="line-through">{label}</span> <span className="font-medium">{slot.isBooked ? 'Booked' : 'Past'}</span>
      </div>
    );
  }

  return (
    <button
      type="button"
      disabled={!canBook}
      aria-pressed={selected}
      onClick={() => onSelect(slot)}
      className={cx(
        'w-full rounded-md border px-2 py-1.5 text-left text-xs font-medium transition',
        selected ? 'border-indigo-600 bg-indigo-600 text-white' : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100',
        'disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-50 disabled:text-slate-400',
      )}
    >
      {label}
    </button>
  );
}
