import { Body, Controller, Post } from '@nestjs/common';
import { CreateSlotRequestSchema, type CreateSlotRequest, type SlotDto } from '@challengeu/contracts';
import { ZodValidationPipe } from '../../common/http/zod-validation.pipe';
import { CurrentUser, Roles, type AuthUser } from '../auth';
import { toSlotDto } from './availability.mapper';
import { AvailabilityService } from './availability.service';

@Controller('availability')
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService) {}

  /** A coach publishes a slot for themself: the coach id comes from the token, never the body. */
  @Roles('COACH')
  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Body(new ZodValidationPipe(CreateSlotRequestSchema)) body: CreateSlotRequest,
  ): Promise<SlotDto> {
    const slot = await this.availability.createSlot(user.id, body);
    return toSlotDto(slot, { isBooked: false, isBookable: true });
  }
}
