import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, In, Repository } from 'typeorm';
import { Role, User } from './entities/user.entity.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { type AuthenticatedUser } from '../common/strategies/jwt.strategy.js';
import { SessionService } from '../session/session.service.js';
import argon2 from 'argon2';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly sessionService: SessionService,
  ) {}

  findById(id: string) {
    return this.userRepo.findOne({
      where: { id },
    });
  }

  findByIdWithPassword(id: string) {
    return this.userRepo.findOne({
      where: { id: id },
      select: { id: true, email: true, role: true, password: true },
    });
  }

  findByEmail(email: string) {
    return this.userRepo.findOneBy({ email });
  }

  findByEmailWithPassword(email: string) {
    return this.userRepo.findOne({
      where: { email: email },
      select: { id: true, email: true, role: true, password: true },
    });
  }

  existsByEmail(email: string) {
    return this.userRepo.existsBy({ email });
  }

  async getById(id: string) {
    const user = await this.findById(id);
    if (!user) throw new NotFoundException('user not found');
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
      if (await this.existsByEmail(email)) {
        throw new ConflictException('email already in use');
      }

      user.email = email;
    }

    if (password) {
      user.password = await argon2.hash(password);
      await this.sessionService.revokeAllSessionsByUserId(id);
    }

    await this.userRepo.save(user);

    return { id: user.id, email: user.email };
  }

  updateUserHashedPassword(id: string, passwordHash: string) {
    return this.userRepo.update(id, { password: passwordHash });
  }

  createVerified(email: string, passwordHash: string) {
    const user = this.userRepo.create({
      email: email,
      password: passwordHash,
      role: Role.User,
    });

    return this.userRepo.save(user);
  }

  async addUser({ email, password }: CreateUserDto) {
    if (await this.existsByEmail(email)) {
      throw new ConflictException('Email already exists');
    }

    const user = this.userRepo.create({
      email: email,
      password: await argon2.hash(password),
      role: Role.User,
    });

    const saved = await this.userRepo.save(user);

    return { id: saved.id, email: saved.email };
  }

  async getVisibleById(actor: AuthenticatedUser, id: string) {
    const target = await this.getById(id);

    if (actor.role === Role.Admin && target.role === Role.User) {
      return target;
    }

    if (actor.role === Role.Owner) {
      return target;
    }

    throw new NotFoundException('user not found');
  }

  async getVisibleUsers(role: Role, email?: string) {
    const visibleRoles: Role[] = role === Role.Owner ? [Role.Admin, Role.User] : [Role.User];

    return email
      ? this.userRepo.find({
          where: {
            email: ILike(`%${email}%`),
            role: In(visibleRoles),
          },
          relations: { reservations: { room: true } },
        })
      : this.userRepo.find({
          where: { role: In(visibleRoles) },
          relations: { reservations: { room: true } },
        });
  }

  async removeUser(id: string) {
    const target = await this.getById(id);

    if (target.role === Role.Owner) {
      throw new ForbiddenException('owner cannot be deleted');
    }

    await this.sessionService.revokeAllSessionsByUserId(id); // بهتره که اول سشن لغو شه بعدش کاربر حذف شه
    await this.userRepo.remove(target);

    return { message: 'user deleted' };
  }

  async updateRole(id: string, role: Role.Admin | Role.User) {
    const target = await this.getById(id);

    if (target.role === Role.Owner) {
      throw new ForbiddenException('owner role cannot be changed');
    }

    target.role = role;

    await this.userRepo.save(target);

    // همه نشست هارو باطل کن موقع تغییر رول
    await this.sessionService.revokeAllSessionsByUserId(id);

    return { id: target.id, role: target.role, email: target.email };
  }
}
