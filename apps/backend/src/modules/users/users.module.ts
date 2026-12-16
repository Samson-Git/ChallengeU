import { Module } from '@nestjs/common';
import { CoachesController } from './coaches.controller';
import { UsersRepository } from './users.repository';
import { UsersService } from './users.service';

@Module({
  controllers: [CoachesController],
  providers: [UsersRepository, UsersService],
  exports: [UsersService],
})
export class UsersModule {}
