import { formatWeekLabel, getCurrentWeekStart, shiftWeek } from '../time';
import { Button } from './button';

interface WeekNavigatorProps {
  weekStart: string;
  timeZone: string;
  onChange: (weekStart: string) => void;
}

export function WeekNavigator({ weekStart, timeZone, onChange }: WeekNavigatorProps) {
  const currentWeek = getCurrentWeekStart(timeZone);
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => onChange(shiftWeek(weekStart, -1))} aria-label="Previous week">
          ← Previous
        </Button>
        <Button variant="secondary" size="sm" disabled={weekStart === currentWeek} onClick={() => onChange(currentWeek)}>
          This week
        </Button>
        <Button variant="secondary" size="sm" onClick={() => onChange(shiftWeek(weekStart, 1))} aria-label="Next week">
          Next →
        </Button>
      </div>
      <p className="text-sm text-slate-700">
        <span className="font-medium">{formatWeekLabel(weekStart)}</span>
        <span className="text-slate-500"> · times in {timeZone}</span>
      </p>
    </div>
  );
}
