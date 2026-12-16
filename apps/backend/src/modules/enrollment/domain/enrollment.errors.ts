import { DomainError } from '../../../common/errors';

export class EmailAlreadyRegisteredError extends DomainError {
  readonly code = 'EMAIL_ALREADY_REGISTERED';

  constructor(email: string) {
    super(`An account already exists for ${email}`);
  }
}

export class StudentNotFoundError extends DomainError {
  readonly code = 'STUDENT_NOT_FOUND';

  constructor(studentId: string) {
    super(`No enrolled student with id ${studentId}`);
  }
}
