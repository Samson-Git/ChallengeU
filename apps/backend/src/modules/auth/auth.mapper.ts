import type { CurrentUserDto, DemoAccountDto } from '@challengeu/contracts';
import type { DirectoryUser } from '../users';

export const toCurrentUserDto = (user: DirectoryUser): CurrentUserDto => ({
  id: user.id,
  email: user.email,
  name: user.name,
  role: user.role,
  timezone: user.timezone,
});

export const toDemoAccountDto = (user: DirectoryUser): DemoAccountDto => ({
  email: user.email,
  name: user.name,
  role: user.role,
  timezone: user.timezone,
});
