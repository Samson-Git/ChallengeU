import { Injectable } from '@nestjs/common';
import type { DirectoryUser } from './directory-user';
import { UsersRepository } from './users.repository';

/** Read-only identity directory. Other modules read users only through this service. */
@Injectable()
export class UsersService {
  constructor(private readonly users: UsersRepository) {}

  findById(id: string): Promise<DirectoryUser | null> {
    return this.users.findById(id);
  }

  findByEmail(email: string): Promise<DirectoryUser | null> {
    return this.users.findByEmail(email);
  }

  async findManyByIds(ids: readonly string[]): Promise<Map<string, DirectoryUser>> {
    if (ids.length === 0) return new Map();
    const found = await this.users.findManyByIds(ids);
    return new Map(found.map((user) => [user.id, user]));
  }

  listCoaches(): Promise<DirectoryUser[]> {
    return this.users.listByRole('COACH');
  }

  listAll(): Promise<DirectoryUser[]> {
    return this.users.listAll();
  }
}
