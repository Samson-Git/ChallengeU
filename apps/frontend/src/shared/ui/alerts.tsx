import type { ReactNode } from 'react';
import { errorMessage } from '../api';
import { cx } from './cx';

/** Shows the user-facing message of any error (ApiError messages are mapped by code). Renders nothing without an error. */
export function ErrorAlert({ error, title, className }: { error: unknown; title?: string; className?: string }) {
  if (!error) return null;
  return (
    <div role="alert" className={cx('rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-800', className)}>
      {title && <p className="font-medium">{title}</p>}
      <p>{errorMessage(error)}</p>
    </div>
  );
}

export function SuccessAlert({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      role="status"
      className={cx('rounded-md border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800', className)}
    >
      {children}
    </div>
  );
}
