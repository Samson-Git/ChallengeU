import { useState, type FormEvent } from 'react';
import { RegisterStudentRequestSchema, SUPPORTED_TIMEZONES, type SupportedTimezone } from '@challengeu/contracts';
import { Button, Card, ErrorAlert, SuccessAlert } from '../../../shared/ui';
import { useRegisterStudent } from '../hooks';

type Field = 'name' | 'email' | 'timezone';

const FIELD_MESSAGES: Record<Field, string> = {
  name: 'Enter a name of 2 to 100 characters.',
  email: 'Enter a valid email.',
  timezone: 'Choose a time zone.',
};

const inputClass = 'rounded-md border border-slate-300 bg-white px-3 py-2 text-sm';

/** Validated with the same contracts schema as the backend: invalid input never leaves the browser. */
export function RegisterStudentForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [timezone, setTimezone] = useState<SupportedTimezone>(SUPPORTED_TIMEZONES[0]);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const [registered, setRegistered] = useState<string | null>(null);
  const register = useRegisterStudent();

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setRegistered(null);
    const parsed = RegisterStudentRequestSchema.safeParse({ name, email, timezone });
    if (!parsed.success) {
      const errors: Partial<Record<Field, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as Field;
        errors[field] = FIELD_MESSAGES[field];
      }
      setFieldErrors(errors);
      return;
    }
    setFieldErrors({});
    register.mutate(parsed.data, {
      onSuccess: (student) => {
        setRegistered(`${student.name} (${student.email})`);
        setName('');
        setEmail('');
      },
    });
  };

  return (
    <Card className="mb-6">
      <h2 className="mb-3 text-lg font-semibold text-slate-800">Register a student</h2>
      <form onSubmit={submit} noValidate className="flex flex-wrap items-start gap-3" aria-label="Register a student">
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Name
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={Boolean(fieldErrors.name)}
            className={inputClass}
          />
          {fieldErrors.name && <span className="text-xs font-normal text-red-700">{fieldErrors.name}</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Email
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={Boolean(fieldErrors.email)}
            className={inputClass}
          />
          {fieldErrors.email && <span className="text-xs font-normal text-red-700">{fieldErrors.email}</span>}
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-700">
          Time zone
          <select
            value={timezone}
            onChange={(event) => setTimezone(event.target.value as SupportedTimezone)}
            className={inputClass}
          >
            {SUPPORTED_TIMEZONES.map((zone) => (
              <option key={zone} value={zone}>
                {zone}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" loading={register.isPending} className="mt-6">
          Register
        </Button>
      </form>
      {registered && <SuccessAlert className="mt-3">Student registered: {registered}. They can log in now.</SuccessAlert>}
      <ErrorAlert error={register.error} title="Could not register this student" className="mt-3" />
    </Card>
  );
}
