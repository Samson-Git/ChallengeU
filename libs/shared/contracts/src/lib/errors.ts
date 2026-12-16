export const ERROR_CODES = [
  'VALIDATION_FAILED',
  'UNAUTHENTICATED',
  'INVALID_CREDENTIALS',
  'FORBIDDEN',
  'NOT_FOUND',
  'SLOT_NOT_FOUND',
  'BOOKING_NOT_FOUND',
  'STUDENT_NOT_FOUND',
  'STUDENT_SUSPENDED',
  'STUDENT_NOT_ENROLLED',
  'SLOT_ALREADY_BOOKED',
  'SLOT_OVERLAP',
  'SLOT_IN_PAST',
  'INVALID_SLOT_DURATION',
  'BOOKING_LIMIT_REACHED',
  'BOOKING_ALREADY_CANCELLED',
  'CANCELLATION_TOO_LATE',
  'EMAIL_ALREADY_REGISTERED',
  'INTERNAL_ERROR',
] as const;
export type ErrorCode = (typeof ERROR_CODES)[number];

/** Body of every error response returned by the API. */
export interface ApiErrorBody {
  statusCode: number;
  code: ErrorCode;
  message: string;
  details?: unknown;
}
