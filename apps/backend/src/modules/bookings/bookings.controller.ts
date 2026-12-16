import { Body, Controller, Get, HttpCode, HttpStatus, Param, Post, Query } from '@nestjs/common';
import {
  BookingScopeSchema,
  CreateBookingRequestSchema,
  IdSchema,
  type BookingDto,
  type BookingEligibilityDto,
  type BookingScope,
  type CreateBookingRequest,
} from '@challengeu/contracts';
import { ZodValidationPipe } from '../../common/http/zod-validation.pipe';
import { CurrentUser, Roles, type AuthUser } from '../auth';
import { BookingsService } from './bookings.service';

/** The acting student always comes from the token, never from the body or the query. */
@Controller('bookings')
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Roles('STUDENT')
  @Post()
  book(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateBookingRequestSchema)) body: CreateBookingRequest,
  ): Promise<BookingDto> {
    return this.bookings.book(user.id, body.slotId);
  }

  @Roles('STUDENT')
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  cancel(
    @CurrentUser() user: AuthUser,
    @Param('id', new ZodValidationPipe(IdSchema)) bookingId: string,
  ): Promise<BookingDto> {
    return this.bookings.cancel(user.id, bookingId);
  }

  @Roles('STUDENT', 'COACH')
  @Get('mine')
  mine(
    @CurrentUser() user: AuthUser,
    @Query('scope', new ZodValidationPipe(BookingScopeSchema)) scope: BookingScope,
  ): Promise<BookingDto[]> {
    return this.bookings.listMine(user, scope);
  }

  @Roles('STUDENT')
  @Get('eligibility')
  eligibility(@CurrentUser() user: AuthUser): Promise<BookingEligibilityDto> {
    return this.bookings.eligibility(user.id);
  }
}
