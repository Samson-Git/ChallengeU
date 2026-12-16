import { Injectable } from '@nestjs/common';
import { EnrollmentService } from '../../enrollment';
import type { StudentAccessPort, StudentAccessStatus } from '../ports/student-access.port';

/**
 * StudentAccessPort backed by the in-process enrollment module.
 * Next year enrollment moves to an external system: this becomes an HTTP adapter to it
 * (and the provider line in BookingsModule changes). Nothing else in bookings changes.
 */
@Injectable()
export class EnrollmentStudentAccessAdapter implements StudentAccessPort {
  constructor(private readonly enrollment: EnrollmentService) {}

  getStatus(studentId: string): Promise<StudentAccessStatus> {
    return this.enrollment.getStatus(studentId);
  }
}
