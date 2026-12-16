import { Controller, Get, Param, Query } from '@nestjs/common';
import { DateRangeQuerySchema, IdSchema, type DateRangeQuery, type SlotDto } from '@challengeu/contracts';
import { ZodValidationPipe } from '../../common/http/zod-validation.pipe';
import { BookingsService } from './bookings.service';

/** Lives in bookings, not availability: "is this slot booked?" is a bookings concern. */
@Controller('coaches/:coachId/slots')
export class BookableSlotsController {
  constructor(private readonly bookings: BookingsService) {}

  @Get()
  list(
    @Param('coachId', new ZodValidationPipe(IdSchema)) coachId: string,
    @Query(new ZodValidationPipe(DateRangeQuerySchema)) range: DateRangeQuery,
  ): Promise<SlotDto[]> {
    return this.bookings.bookableSlots(coachId, range);
  }
}
