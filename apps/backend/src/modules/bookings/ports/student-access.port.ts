/**
 * What bookings needs to know about a student's enrollment, and nothing more.
 * Bookings depends on this port only, never on the enrollment module itself.
 */
export const STUDENT_ACCESS = Symbol('STUDENT_ACCESS');

export type StudentAccessStatus = 'ACTIVE' | 'SUSPENDED' | 'NOT_ENROLLED';

export interface StudentAccessPort {
  getStatus(studentId: string): Promise<StudentAccessStatus>;
}
