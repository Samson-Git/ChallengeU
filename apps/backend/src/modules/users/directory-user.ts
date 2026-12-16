import type { Role, SupportedTimezone } from '@challengeu/contracts';

/** A user as the directory exposes it to other modules (never a Prisma object). */
export interface DirectoryUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  timezone: SupportedTimezone;
  createdAt: Date;
}
