import { Module } from '@nestjs/common';
import { AvailabilityController } from './availability.controller';
import { AvailabilityRepository } from './availability.repository';
import { AvailabilityService } from './availability.service';

/**
 * Owns `availability_slots`. Depends on no other business module.
 * GET /coaches/:coachId/slots lives in bookings: "is it booked?" is a bookings concern.
 */
@Module({
  controllers: [AvailabilityController],
  providers: [AvailabilityRepository, AvailabilityService],
  exports: [AvailabilityService],
})
export class AvailabilityModule {}
