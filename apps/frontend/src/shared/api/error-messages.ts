import type { ErrorCode } from '@challengeu/contracts';
import { isApiError } from './api-error';

const ERROR_MESSAGES: Record<ErrorCode, string> = {
  VALIDATION_FAILED: 'Some of the information is invalid. Please check it and try again.',
  UNAUTHENTICATED: 'Your session has expired. Please log in again.',
  INVALID_CREDENTIALS: 'No account matches this email.',
  FORBIDDEN: 'You are not allowed to do this.',
  NOT_FOUND: 'This page or item does not exist.',
  SLOT_NOT_FOUND: 'This slot no longer exists.',
  BOOKING_NOT_FOUND: 'This booking could not be found.',
  STUDENT_NOT_FOUND: 'This student could not be found.',
  STUDENT_SUSPENDED: 'Your enrollment is suspended, so you cannot book new sessions.',
  STUDENT_NOT_ENROLLED: 'You need an active enrollment to book sessions.',
  SLOT_ALREADY_BOOKED: 'Someone just booked this slot. Please pick another one.',
  SLOT_OVERLAP: 'This slot overlaps one of your existing slots.',
  SLOT_IN_PAST: 'This time is already in the past.',
  INVALID_SLOT_DURATION: 'A slot must last 30 or 60 minutes.',
  BOOKING_LIMIT_REACHED: 'You already have 3 upcoming sessions, the maximum. Cancel one to book another.',
  BOOKING_ALREADY_CANCELLED: 'This booking is already cancelled.',
  CANCELLATION_TOO_LATE: 'Sessions can only be cancelled at least 24 hours before they start.',
  EMAIL_ALREADY_REGISTERED: 'An account already exists with this email.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
};

/** A message to show the user for any thrown value. */
export function errorMessage(error: unknown): string {
  if (isApiError(error)) {
    // status 0: the server could not be reached; its message says so.
    return error.status === 0 ? error.message : (ERROR_MESSAGES[error.code] ?? error.message);
  }
  return 'Something went wrong. Please try again.';
}
