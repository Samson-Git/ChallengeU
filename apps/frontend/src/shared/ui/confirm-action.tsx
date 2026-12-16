import { useState } from 'react';
import { Button, type ButtonProps } from './button';

interface ConfirmActionProps {
  label: string;
  onConfirm: () => void;
  question?: string;
  confirmLabel?: string;
  variant?: ButtonProps['variant'];
  loading?: boolean;
  disabled?: boolean;
}

/** Two-step inline confirmation: [label] → "Are you sure?" [Confirm] [Back]. */
export function ConfirmAction({
  label,
  onConfirm,
  question = 'Are you sure?',
  confirmLabel = 'Confirm',
  variant = 'danger',
  loading = false,
  disabled = false,
}: ConfirmActionProps) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming && !loading) {
    return (
      <Button size="sm" variant={variant === 'danger' ? 'secondary' : variant} disabled={disabled} onClick={() => setConfirming(true)}>
        {label}
      </Button>
    );
  }

  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-sm text-slate-600">{question}</span>
      <Button
        size="sm"
        variant={variant}
        loading={loading}
        onClick={() => {
          onConfirm();
          setConfirming(false);
        }}
      >
        {confirmLabel}
      </Button>
      <Button size="sm" variant="secondary" disabled={loading} onClick={() => setConfirming(false)}>
        Back
      </Button>
    </span>
  );
}
