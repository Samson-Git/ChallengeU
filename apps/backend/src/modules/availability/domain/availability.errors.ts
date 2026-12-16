import { DomainError } from '../../../common/errors';

export class InvalidSlotDurationError extends DomainError {
  readonly code = 'INVALID_SLOT_DURATION';

  constructor(durationMinutes: number, allowed: readonly number[]) {
    super(`A slot lasts ${allowed.join(' or ')} minutes, not ${durationMinutes}`);
  }
}

export class SlotInPastError extends DomainError {
  readonly code = 'SLOT_IN_PAST';

  constructor() {
    super('A slot must start in the future');
  }
}

export class SlotOverlapError extends DomainError {
  readonly code = 'SLOT_OVERLAP';

  constructor() {
    super('This slot overlaps one of your existing slots');
  }
}

export class SlotNotFoundError extends DomainError {
  readonly code = 'SLOT_NOT_FOUND';

  constructor(slotId: string) {
    super(`No slot with id ${slotId}`);
  }
}
