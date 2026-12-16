import { Controller, Get } from '@nestjs/common';
import type { CoachDto } from '@challengeu/contracts';
import { toCoachDto } from './users.mapper';
import { UsersService } from './users.service';

@Controller('coaches')
export class CoachesController {
  constructor(private readonly users: UsersService) {}

  @Get()
  async list(): Promise<CoachDto[]> {
    return (await this.users.listCoaches()).map(toCoachDto);
  }
}
