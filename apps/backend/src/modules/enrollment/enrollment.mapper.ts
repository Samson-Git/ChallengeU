import type { StudentDto } from '@challengeu/contracts';
import type { EnrolledStudent } from './enrolled-student';

export const toStudentDto = (student: EnrolledStudent): StudentDto => ({
  id: student.id,
  name: student.name,
  email: student.email,
  timezone: student.timezone,
  status: student.status,
  enrolledAt: student.enrolledAt.toISOString(),
});
