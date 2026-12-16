import type { EnrollmentStatus, SupportedTimezone } from '@challengeu/contracts';

export interface EnrolledStudent {
  id: string;
  name: string;
  email: string;
  timezone: SupportedTimezone;
  status: EnrollmentStatus;
  enrolledAt: Date;
}

/** What the rest of the platform may know about a student's enrollment. */
export type EnrollmentAccessStatus = EnrollmentStatus | 'NOT_ENROLLED';
