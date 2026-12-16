import { useAuth } from '../../../shared/auth';
import { EmptyState, ErrorAlert, PageHeader, Spinner } from '../../../shared/ui';
import { RegisterStudentForm } from '../components/register-student-form';
import { StudentsTable } from '../components/students-table';
import { useStudents } from '../hooks';

export function EnrollmentPage() {
  const { user } = useAuth();
  const students = useStudents();

  return (
    <>
      <PageHeader title="Students" description="Register students and manage their enrollment." />
      <RegisterStudentForm />
      {students.isPending && <Spinner label="Loading students" />}
      <ErrorAlert error={students.error} title="Could not load the students" />
      {students.data?.length === 0 && <EmptyState title="No students yet" description="Register the first one above." />}
      {students.data && students.data.length > 0 && (
        <StudentsTable students={students.data} timeZone={user?.timezone ?? 'UTC'} />
      )}
    </>
  );
}
