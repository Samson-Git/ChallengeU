import type { EnrollmentStatus, RegisterStudentRequest, StudentDto } from '@challengeu/contracts';
import { apiFetch } from '../../shared/api';

export const fetchStudents = () => apiFetch<StudentDto[]>('/enrollment/students');

export const registerStudent = (request: RegisterStudentRequest) =>
  apiFetch<StudentDto>('/enrollment/students', { method: 'POST', body: request });

export const updateStudentStatus = (studentId: string, status: EnrollmentStatus) =>
  apiFetch<StudentDto>(`/enrollment/students/${studentId}/status`, { method: 'PATCH', body: { status } });
