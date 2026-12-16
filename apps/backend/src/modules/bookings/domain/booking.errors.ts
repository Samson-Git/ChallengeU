import { DomainError } from '../../../common/errors';

export class StudentSuspendedError extends DomainError {
  readonly code = 'STUDENT_SUSPENDED';

  constructor() {
    super('Your enrollment is suspended: you cannot book new sessions');
  }
}

export class StudentNotEnrolledError extends DomainError {
  readonly code = 'STUDENT_NOT_ENROLLED';

  constructor() {
    super('Only enrolled students can book sessions');
  }
}

export class SlotAlreadyStartedError extends DomainError {
  readonly code = 'SLOT_IN_PAST';

  constructor() {
    super('This slot has already started');
  }
}

export class BookingLimitReachedError extends DomainError {
  readonly code = 'BOOKING_LIMIT_REACHED';

  constructor(max: number) {
    super(`You already have ${max} upcoming sessions, the maximum allowed`);
  }
}

export class SlotAlreadyBookedError extends DomainError {
  readonly code = 'SLOT_ALREADY_BOOKED';

  constructor() {
    super('This slot has just been booked by someone else');
  }
}

export class BookingNotFoundError extends DomainError {
  readonly code = 'BOOKING_NOT_FOUND';

  constructor(bookingId: string) {
    super(`No booking with id ${bookingId}`);
  }
}

export class BookingAlreadyCancelledError extends DomainError {
  readonly code = 'BOOKING_ALREADY_CANCELLED';

  constructor() {
    super('This booking is already cancelled');
  }
}

export class CancellationTooLateError extends DomainError {
  readonly code = 'CANCELLATION_TOO_LATE';

  constructor() {
    super('A session can only be cancelled at least 24 hours before it starts');
  }
}
