/**
 * Enrollment is planned to move to an EXTERNAL system next year.
 * Consumers (e.g. bookings) must go through a port that calls `getStatus()`, never through this
 * module's tables or repository, so that switching to the external system only means a new adapter.
 */
import { Injectable } from '@nestjs/common';
import type { EnrollmentStatus, RegisterStudentRequest } from '@challengeu/contracts';
import type { EnrolledStudent, EnrollmentAccessStatus } from './enrolled-student';
import { EnrollmentRepository } from './enrollment.repository';

@Injectable()
export class EnrollmentService {
  constructor(private readonly enrollments: EnrollmentRepository) {}

  listStudents(): Promise<EnrolledStudent[]> {
    return this.enrollments.listStudents();
  }

  /** Creates the STUDENT account and its ACTIVE enrollment atomically. */
  registerStudent(request: RegisterStudentRequest): Promise<EnrolledStudent> {
    return this.enrollments.registerStudent(request);
  }

  setStatus(studentId: string, status: EnrollmentStatus): Promise<EnrolledStudent> {
    return this.enrollments.setStatus(studentId, status);
  }

  /** The only method other modules may rely on (through their port). */
  async getStatus(studentId: string): Promise<EnrollmentAccessStatus> {
    return (await this.enrollments.findStatus(studentId)) ?? 'NOT_ENROLLED';
  }
}
