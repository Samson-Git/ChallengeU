import { useState } from 'react';
import type { StudentDto } from '@challengeu/contracts';
import { formatDate } from '../../../shared/time';
import { Badge, ConfirmAction, ErrorAlert, SuccessAlert } from '../../../shared/ui';
import { useUpdateStudentStatus } from '../hooks';

export function StudentsTable({ students, timeZone }: { students: StudentDto[]; timeZone: string }) {
  const updateStatus = useUpdateStudentStatus();
  const [changed, setChanged] = useState<string | null>(null);

  const toggle = (student: StudentDto) => {
    const status = student.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE';
    setChanged(null);
    updateStatus.mutate(
      { studentId: student.id, status },
      { onSuccess: () => setChanged(`${student.name} is now ${status === 'ACTIVE' ? 'active' : 'suspended'}.`) },
    );
  };

  return (
    <>
      {changed && <SuccessAlert className="mb-3">{changed}</SuccessAlert>}
      <ErrorAlert error={updateStatus.error} title="Could not change the status" className="mb-3" />
      <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
        <table className="min-w-full text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Time zone</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2">Enrolled</th>
              <th className="px-4 py-2">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {students.map((student) => {
              const isActive = student.status === 'ACTIVE';
              return (
                <tr key={student.id}>
                  <td className="px-4 py-2 font-medium text-slate-900">{student.name}</td>
                  <td className="px-4 py-2 text-slate-600">{student.email}</td>
                  <td className="px-4 py-2 text-slate-600">{student.timezone}</td>
                  <td className="px-4 py-2">
                    <Badge tone={isActive ? 'success' : 'warning'}>{isActive ? 'Active' : 'Suspended'}</Badge>
                  </td>
                  <td className="px-4 py-2 text-slate-600">{formatDate(student.enrolledAt, timeZone)}</td>
                  <td className="px-4 py-2 text-right">
                    <ConfirmAction
                      label={isActive ? 'Suspend' : 'Reactivate'}
                      question={isActive ? `Suspend ${student.name}?` : `Reactivate ${student.name}?`}
                      confirmLabel={isActive ? 'Yes, suspend' : 'Yes, reactivate'}
                      variant={isActive ? 'danger' : 'primary'}
                      loading={updateStatus.isPending && updateStatus.variables?.studentId === student.id}
                      onConfirm={() => toggle(student)}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}
