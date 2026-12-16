import { Injectable } from '@nestjs/common';
import type { User } from '@prisma/client';
import type { SupportedTimezone } from '@challengeu/contracts';
import { PrismaService } from '../../database/prisma.service';
import type { DirectoryUser } from './directory-user';

const toDirectoryUser = (row: User): DirectoryUser => ({
  id: row.id,
  email: row.email,
  name: row.name,
  role: row.role,
  timezone: row.timezone as SupportedTimezone,
  createdAt: row.createdAt,
});

@Injectable()
export class UsersRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findById(id: string): Promise<DirectoryUser | null> {
    const row = await this.prisma.user.findUnique({ where: { id } });
    return row && toDirectoryUser(row);
  }

  async findByEmail(email: string): Promise<DirectoryUser | null> {
    const row = await this.prisma.user.findFirst({
      where: { email: { equals: email.trim(), mode: 'insensitive' } },
    });
    return row && toDirectoryUser(row);
  }

  async findManyByIds(ids: readonly string[]): Promise<DirectoryUser[]> {
    const rows = await this.prisma.user.findMany({ where: { id: { in: [...new Set(ids)] } } });
    return rows.map(toDirectoryUser);
  }

  async listByRole(role: User['role']): Promise<DirectoryUser[]> {
    const rows = await this.prisma.user.findMany({ where: { role }, orderBy: { name: 'asc' } });
    return rows.map(toDirectoryUser);
  }

  async listAll(): Promise<DirectoryUser[]> {
    const rows = await this.prisma.user.findMany({ orderBy: { name: 'asc' } });
    return rows.map(toDirectoryUser);
  }
}
