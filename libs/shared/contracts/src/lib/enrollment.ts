import { z } from 'zod';
import { TimezoneSchema, type SupportedTimezone } from './common';
import { ENROLLMENT_STATUSES, type EnrollmentStatus } from './enums';

export const RegisterStudentRequestSchema = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.email(),
  timezone: TimezoneSchema,
});
export type RegisterStudentRequest = z.infer<typeof RegisterStudentRequestSchema>;

export const UpdateStudentStatusRequestSchema = z.object({
  status: z.enum(ENROLLMENT_STATUSES),
});
export type UpdateStudentStatusRequest = z.infer<typeof UpdateStudentStatusRequestSchema>;

export interface StudentDto {
  id: string;
  name: string;
  email: string;
  timezone: SupportedTimezone;
  status: EnrollmentStatus;
  enrolledAt: string;
}
