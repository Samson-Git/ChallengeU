import { Module } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ClockModule } from '../common/clock';
import { AllExceptionsFilter } from '../common/errors';
import { DatabaseModule } from '../database/database.module';
import { AuthModule } from '../modules/auth';
import { AvailabilityModule } from '../modules/availability';
import { BookingsModule } from '../modules/bookings';
import { EnrollmentModule } from '../modules/enrollment';
import { NotificationsModule } from '../modules/notifications';
import { UsersModule } from '../modules/users';
import { HealthController } from './health.controller';

/** Composition root: wires infrastructure and business modules, nothing else. */
@Module({
  imports: [
    DatabaseModule,
    ClockModule,
    EventEmitterModule.forRoot(),
    UsersModule,
    AuthModule,
    EnrollmentModule,
    AvailabilityModule,
    BookingsModule,
    NotificationsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_FILTER, useClass: AllExceptionsFilter }],
})
export class AppModule {}
