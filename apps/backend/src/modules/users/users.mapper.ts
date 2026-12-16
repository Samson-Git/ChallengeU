import type { CoachDto } from '@challengeu/contracts';
import type { DirectoryUser } from './directory-user';

export const toCoachDto = (user: DirectoryUser): CoachDto => ({
  id: user.id,
  name: user.name,
  timezone: user.timezone,
});
