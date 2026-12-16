import type { ErrorCode } from '@challengeu/contracts';

/** Base class for business-rule violations. The global filter maps `code` to an HTTP status. */
export abstract class DomainError extends Error {
  abstract readonly code: ErrorCode;

  constructor(message: string) {
    super(message);
    this.name = new.target.name;
  }
}
