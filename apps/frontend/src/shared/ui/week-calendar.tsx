import type { ReactNode } from 'react';
import { formatDayLabel, weekDays } from '../time';
import { cx } from './cx';

interface WeekCalendarProps<T> {
  weekStart: string;
  items: readonly T[];
  /** The 'YYYY-MM-DD' day an item belongs to, in the viewer's zone (see dayKey). */
  getItemDay: (item: T) => string;
  /** Renders one day's items (already filtered, in the given order). */
  renderDay: (items: T[], day: string) => ReactNode;
  /** Highlighted day, usually today in the viewer's zone. */
  today?: string;
}

/** Seven columns, Monday first. Grouping is generic; rendering is up to the caller. */
export function WeekCalendar<T>({ weekStart, items, getItemDay, renderDay, today }: WeekCalendarProps<T>) {
  const days = weekDays(weekStart);
  const byDay = new Map<string, T[]>(days.map((day) => [day, []]));
  for (const item of items) byDay.get(getItemDay(item))?.push(item);

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-7">
      {days.map((day) => (
        <section
          key={day}
          aria-label={formatDayLabel(day)}
          className={cx('min-h-24 rounded-lg border bg-white p-2', day === today ? 'border-indigo-400' : 'border-slate-200')}
        >
          <h2 className={cx('mb-2 text-xs font-semibold uppercase', day === today ? 'text-indigo-700' : 'text-slate-500')}>
            {formatDayLabel(day)}
          </h2>
          {renderDay(byDay.get(day) ?? [], day)}
        </section>
      ))}
    </div>
  );
}
