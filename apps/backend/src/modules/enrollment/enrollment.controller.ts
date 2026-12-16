import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import {
  IdSchema,
  RegisterStudentRequestSchema,
  UpdateStudentStatusRequestSchema,
  type RegisterStudentRequest,
  type StudentDto,
  type UpdateStudentStatusRequest,
} from '@challengeu/contracts';
import { ZodValidationPipe } from '../../common/http/zod-validation.pipe';
import { Roles } from '../auth';
import { toStudentDto } from './enrollment.mapper';
import { EnrollmentService } from './enrollment.service';

@Roles('ENROLLMENT_STAFF')
@Controller('enrollment/students')
export class EnrollmentController {
  constructor(private readonly enrollment: EnrollmentService) {}

  @Get()
  async list(): Promise<StudentDto[]> {
    return (await this.enrollment.listStudents()).map(toStudentDto);
  }

  @Post()
  async register(
    @Body(new ZodValidationPipe(RegisterStudentRequestSchema)) body: RegisterStudentRequest,
  ): Promise<StudentDto> {
    return toStudentDto(await this.enrollment.registerStudent(body));
  }

  @Patch(':id/status')
  async setStatus(
    @Param('id', new ZodValidationPipe(IdSchema)) studentId: string,
    @Body(new ZodValidationPipe(UpdateStudentStatusRequestSchema)) body: UpdateStudentStatusRequest,
  ): Promise<StudentDto> {
    return toStudentDto(await this.enrollment.setStatus(studentId, body.status));
  }
}
