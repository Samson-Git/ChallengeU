import { Module } from '@nestjs/common';
import { AvailabilityModule } from '../availability';
import { EnrollmentModule } from '../enrollment';
import { UsersModule } from '../users';
import { EnrollmentStudentAccessAdapter } from './adapters/enrollment-student-access.adapter';
import { BookableSlotsController } from './bookable-slots.controller';
import { BookingsController } from './bookings.controller';
import { BookingsRepository } from './bookings.repository';
import { BookingsService } from './bookings.service';
import { STUDENT_ACCESS } from './ports/student-access.port';

/** Owns `bookings`. Emits booking events; never imports their listeners. */
@Module({
  imports: [
    AvailabilityModule,
    UsersModule,
    EnrollmentModule, // only to wire the adapter below
  ],
  controllers: [BookingsController, BookableSlotsController],
  providers: [
    BookingsRepository,
    BookingsService,
    // Enrollment boundary: swap this line for an HTTP adapter when enrollment becomes external.
    { provide: STUDENT_ACCESS, useClass: EnrollmentStudentAccessAdapter },
  ],
})
export class BookingsModule {}
