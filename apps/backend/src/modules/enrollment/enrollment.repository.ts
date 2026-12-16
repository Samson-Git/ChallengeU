import { Injectable } from '@nestjs/common';
import { Prisma, type Enrollment, type User } from '@prisma/client';
import type { EnrollmentStatus, RegisterStudentRequest, SupportedTimezone } from '@challengeu/contracts';
import { PrismaService } from '../../database/prisma.service';
import { EmailAlreadyRegisteredError, StudentNotFoundError } from './domain/enrollment.errors';
import type { EnrolledStudent } from './enrolled-student';

const toEnrolledStudent = (enrollment: Enrollment, student: User): EnrolledStudent => ({
  id: student.id,
  name: student.name,
  email: student.email,
  timezone: student.timezone as SupportedTimezone,
  status: enrollment.status,
  enrolledAt: enrollment.enrolledAt,
});

const isPrismaError = (error: unknown, code: string): boolean =>
  error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;

@Injectable()
export class EnrollmentRepository {
  constructor(private readonly prisma: PrismaService) {}

  async listStudents(): Promise<EnrolledStudent[]> {
    const rows = await this.prisma.enrollment.findMany({
      include: { student: true },
      orderBy: { student: { name: 'asc' } },
    });
    return rows.map((row) => toEnrolledStudent(row, row.student));
  }

  /**
   * Documented exception to "a module writes only its own tables": registration provisions the
   * student's platform account (users row) and the enrollment in one atomic nested write.
   */
  async registerStudent(request: RegisterStudentRequest): Promise<EnrolledStudent> {
    const email = request.email.toLowerCase();
    try {
      const student = await this.prisma.user.create({
        data: {
          email,
          name: request.name,
          role: 'STUDENT',
          timezone: request.timezone,
          enrollment: { create: { status: 'ACTIVE' } },
        },
        include: { enrollment: true },
      });
      if (!student.enrollment) throw new Error('Nested enrollment write returned no enrollment');
      return toEnrolledStudent(student.enrollment, student);
    } catch (error) {
      if (isPrismaError(error, 'P2002')) throw new EmailAlreadyRegisteredError(email);
      throw error;
    }
  }

  async setStatus(studentId: string, status: EnrollmentStatus): Promise<EnrolledStudent> {
    try {
      const row = await this.prisma.enrollment.update({
        where: { studentId },
        data: { status },
        include: { student: true },
      });
      return toEnrolledStudent(row, row.student);
    } catch (error) {
      if (isPrismaError(error, 'P2025')) throw new StudentNotFoundError(studentId);
      throw error;
    }
  }

  async findStatus(studentId: string): Promise<EnrollmentStatus | null> {
    const row = await this.prisma.enrollment.findUnique({
      where: { studentId },
      select: { status: true },
    });
    return row?.status ?? null;
  }
}
