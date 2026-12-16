import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { EnrollmentStatus, RegisterStudentRequest } from '@challengeu/contracts';
import { fetchStudents, registerStudent, updateStudentStatus } from './api';

export const enrollmentKeys = {
  students: ['enrollment', 'students'] as const,
};

export const useStudents = () => useQuery({ queryKey: enrollmentKeys.students, queryFn: fetchStudents });

function useInvalidateStudents() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: enrollmentKeys.students });
}

export function useRegisterStudent() {
  const invalidate = useInvalidateStudents();
  return useMutation({ mutationFn: (request: RegisterStudentRequest) => registerStudent(request), onSuccess: invalidate });
}

export function useUpdateStudentStatus() {
  const invalidate = useInvalidateStudents();
  return useMutation({
    mutationFn: ({ studentId, status }: { studentId: string; status: EnrollmentStatus }) =>
      updateStudentStatus(studentId, status),
    onSettled: invalidate,
  });
}
