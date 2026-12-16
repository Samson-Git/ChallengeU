import type { CoachDto } from '@challengeu/contracts';

interface CoachSelectProps {
  coaches: CoachDto[];
  value: string | undefined;
  onChange: (coachId: string) => void;
}

export function CoachSelect({ coaches, value, onChange }: CoachSelectProps) {
  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      <label htmlFor="coach-select" className="text-sm font-medium text-slate-700">
        Coach
      </label>
      <select
        id="coach-select"
        value={value ?? ''}
        onChange={(event) => onChange(event.target.value)}
        className="rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
      >
        {coaches.map((coach) => (
          <option key={coach.id} value={coach.id}>
            {coach.name} ({coach.timezone})
          </option>
        ))}
      </select>
    </div>
  );
}
