import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { SessionService } from '../session/session.service.js';
import argon2 from 'argon2';
import { InjectDrizzle } from '@nestjs/drizzle';
import { users } from '../database/schema/users.schema.js';
import { and, eq, ne } from 'drizzle-orm';
import { Role } from '../common/decorators/roles.decorator.js';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { relations } from '../database/relations.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectDrizzle() private readonly db: NodePgDatabase<typeof relations>,
    private readonly sessionService: SessionService,
  ) {}

  async findById(id: string) {
    const [user] = await this.db.select().from(users).where(eq(users.id, id)).limit(1);

    return user ?? null;
  }

  async findByIdWithPassword(id: string) {
    const [user] = await this.db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        password: users.password,
      })
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    return user ?? null;
  }

  async findByEmail(email: string) {
    const [user] = await this.db.select().from(users).where(eq(users.email, email)).limit(1);

    return user ?? null;
  }

  async findByEmailWithPassword(email: string) {
    const [user] = await this.db
      .select({
        id: users.id,
        email: users.email,
        role: users.role,
        password: users.password,
      })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    return user ?? null;
  }

  async existsByEmail(email: string) {
    const [user] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);

    return !!user;
  }

  async getById(id: string) {
    const user = await this.findById(id);

    if (!user) {
      throw new NotFoundException('user not found');
    }

    return user;
  }

  async getMe(id: string) {
    const user = await this.db.query.users.findFirst({
      where: { id: id },

      columns: { password: false },

      with: {
        reservations: {
          with: {
            room: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('user not found');
    }

    return user;
  }

  async updateUserInformation(id: string, { email, password }: UpdateUserDto) {
    if (!email && !password) {
      throw new BadRequestException('No fields provided for update');
    }

    const user = await this.findByIdWithPassword(id);

    if (!user) {
      throw new NotFoundException('user not found');
    }

    if (email && email !== user.email) {
      const [existingUser] = await this.db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, email), ne(users.id, id)))
        .limit(1);

      if (existingUser) {
        throw new ConflictException('email already in use');
      }
    }

    const updateData: {
      email?: string;
      password?: string;
    } = {};

    if (email && email !== user.email) {
      updateData.email = email;
    }

    if (password) {
      updateData.password = await argon2.hash(password);
    }

    if (Object.keys(updateData).length === 0) {
      return { id: user.id, email: user.email };
    }

    const [updatedUser] = await this.db.update(users).set(updateData).where(eq(users.id, id)).returning({
      id: users.id,
      email: users.email,
    });

    if (password) {
      await this.sessionService.revokeAllSessionsByUserId(id);
    }

    return updatedUser;
  }

  async updateUserHashedPassword(id: string, passwordHash: string) {
    const [updatedUser] = await this.db
      .update(users)
      .set({ password: passwordHash })
      .where(eq(users.id, id))
      .returning({ id: users.id });

    return updatedUser;
  }

  async createVerified(email: string, passwordHash: string) {
    const [user] = await this.db
      .insert(users)
      .values({
        email,
        password: passwordHash,
        role: Role.User,
      })
      .returning();

    return user;
  }

  async addUser({ email, password }: CreateUserDto) {
    if (await this.existsByEmail(email)) {
      throw new ConflictException('Email already exists');
    }

    const [user] = await this.db
      .insert(users)
      .values({
        email,
        password: await argon2.hash(password),
        role: Role.User,
      })
      .returning({
        id: users.id,
        email: users.email,
      });

    return user;
  }

  async getUserById(role: Role, id: string) {
    const user = await this.db.query.users.findFirst({
      where: { id: id },

      columns: { password: false },

      with: {
        reservations: {
          with: {
            room: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('user not found');
    }

    if (role === Role.Admin && user.role === Role.User) {
      return user;
    }

    if (role === Role.Owner) {
      return user;
    }

    throw new NotFoundException('user not found');
  }

  async getUsers(role: Role, email?: string) {
    const visibleRoles: Role[] = role === Role.Owner ? [Role.Admin, Role.User] : [Role.User];

    return this.db.query.users.findMany({
      where: {
        role: { in: visibleRoles },
        ...(email && { email: { ilike: `%${email}%` } }),
      },

      columns: { password: false },

      with: {
        reservations: true,
      },
    });
  }

  async removeUser(id: string) {
    const user = await this.getById(id);

    if (user.role === Role.Owner) {
      throw new ForbiddenException('owner cannot be deleted');
    }

    await this.sessionService.revokeAllSessionsByUserId(id);

    await this.db.delete(users).where(eq(users.id, id));

    return { message: 'user deleted' };
  }

  async updateRole(id: string, role: Role.Admin | Role.User) {
    const user = await this.getById(id);

    if (user.role === Role.Owner) {
      throw new ForbiddenException('owner role cannot be changed');
    }

    const [updatedUser] = await this.db.update(users).set({ role }).where(eq(users.id, id)).returning({
      id: users.id,
      role: users.role,
      email: users.email,
    });

    await this.sessionService.revokeAllSessionsByUserId(id);

    return updatedUser;
  }
}
