import { Inject, Injectable, Logger } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type {
  BookingDto,
  BookingEligibilityDto,
  BookingScope,
  DateRangeQuery,
  SlotDto,
} from '@challengeu/contracts';
import { CLOCK, type Clock } from '../../common/clock';
import type { AuthUser } from '../auth';
import { AvailabilityService, toSlotDto } from '../availability';
import { UsersService } from '../users';
import type { Booking } from './booking';
import { BOOKING_CANCELLED, BOOKING_CREATED, type BookingEvent } from './booking.events';
import { BookingsRepository } from './bookings.repository';
import { toBookingDto } from './bookings.mapper';
import { BookingNotFoundError } from './domain/booking.errors';
import { assertCanBook, assertCanCancel, canCancel, getEligibility } from './domain/booking.policy';
import { STUDENT_ACCESS, type StudentAccessPort } from './ports/student-access.port';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private readonly bookings: BookingsRepository,
    private readonly availability: AvailabilityService,
    private readonly users: UsersService,
    @Inject(STUDENT_ACCESS) private readonly studentAccess: StudentAccessPort,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly events: EventEmitter2,
  ) {}

  async book(studentId: string, slotId: string): Promise<BookingDto> {
    // Remote-ready reads happen BEFORE the transaction: no row lock is held while calling them.
    const accessStatus = await this.studentAccess.getStatus(studentId);
    const slot = await this.availability.getSlot(slotId);
    const now = this.clock.now();

    assertCanBook({ accessStatus, slotStartsAt: slot.startsAt, now });
    const booking = await this.bookings.createActiveBooking({ studentId, slot, now });

    await this.publish(BOOKING_CREATED, booking, now);
    return this.toDto(booking, 'STUDENT', now);
  }

  async cancel(studentId: string, bookingId: string): Promise<BookingDto> {
    const booking = await this.bookings.findById(bookingId);
    // Someone else's booking looks exactly like a missing one: existence is not leaked.
    if (!booking || booking.studentId !== studentId) throw new BookingNotFoundError(bookingId);

    const now = this.clock.now();
    assertCanCancel({ status: booking.status, startsAt: booking.startsAt, now });
    const cancelled = await this.bookings.cancel(bookingId, now);

    await this.publish(BOOKING_CANCELLED, cancelled, now);
    return this.toDto(cancelled, 'STUDENT', now);
  }

  /** A student sees their own bookings; a coach sees the bookings on their slots. */
  async listMine(user: AuthUser, scope: BookingScope): Promise<BookingDto[]> {
    const now = this.clock.now();
    const bookings =
      user.role === 'COACH'
        ? await this.bookings.listForCoach(user.id, scope, now)
        : await this.bookings.listForStudent(user.id, scope, now);
    return this.toDtos(bookings, user.role, now);
  }

  async eligibility(studentId: string): Promise<BookingEligibilityDto> {
    const accessStatus = await this.studentAccess.getStatus(studentId);
    const upcomingActiveCount = await this.bookings.countUpcomingActive(studentId, this.clock.now());
    return getEligibility({ accessStatus, upcomingActiveCount });
  }

  /** A coach's slots in the range, with whether each one is booked and can still be booked. */
  async bookableSlots(coachId: string, range: DateRangeQuery): Promise<SlotDto[]> {
    const slots = await this.availability.listSlots(coachId, new Date(range.from), new Date(range.to));
    const booked = await this.bookings.findActiveSlotIds(slots.map((slot) => slot.id));
    const now = this.clock.now();
    return slots.map((slot) => {
      const isBooked = booked.has(slot.id);
      return toSlotDto(slot, { isBooked, isBookable: !isBooked && slot.startsAt > now });
    });
  }

  /** After commit. A notification problem is logged and never fails the booking itself. */
  private async publish(eventName: string, booking: Booking, now: Date): Promise<void> {
    const event: BookingEvent = {
      bookingId: booking.id,
      studentId: booking.studentId,
      coachId: booking.coachId,
      startsAt: booking.startsAt,
      endsAt: booking.endsAt,
      occurredAt: now,
    };
    try {
      await this.events.emitAsync(eventName, event);
    } catch (error) {
      this.logger.error(
        `Listener failed for ${eventName} (booking ${booking.id})`,
        error instanceof Error ? error.stack : String(error),
      );
    }
  }

  private async toDto(booking: Booking, viewerRole: AuthUser['role'], now: Date): Promise<BookingDto> {
    const [dto] = await this.toDtos([booking], viewerRole, now);
    return dto;
  }

  private async toDtos(bookings: Booking[], viewerRole: AuthUser['role'], now: Date): Promise<BookingDto[]> {
    const users = await this.users.findManyByIds(bookings.flatMap((b) => [b.studentId, b.coachId]));
    return bookings.map((booking) =>
      toBookingDto(booking, users, viewerRole === 'STUDENT' && canCancel({ ...booking, now })),
    );
  }
}
