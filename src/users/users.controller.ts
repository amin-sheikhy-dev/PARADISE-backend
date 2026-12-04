import { Controller, Get, Body, Patch, Param, Delete, Query, UseGuards, ParseUUIDPipe, Post } from '@nestjs/common';
import { UsersService } from './users.service.js';
import { JwtGuard } from '../common/guards/jwt.guard.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { RolesGuard } from '../common/guards/roles.guard.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from './entities/user.entity.js';
import { UpdateRoleDto } from './dto/update-role.dto.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { type AuthenticatedUser } from '../common/strategies/jwt.strategy.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { ParseEmailPipe } from '../common/pipes/parse-email.pipe.js';

@ApiTags('Users')
@Controller('users')
@ApiBearerAuth()
@UseGuards(JwtGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles(Role.Admin, Role.Owner)
  @ApiQuery({ name: 'email', required: false, example: 'user@example.com' })
  getAllUsers(@CurrentUser('role') role: Role, @Query('email', ParseEmailPipe) email?: string) {
    return this.usersService.getVisibleUsers(role, email);
  }

  @Post()
  @Roles(Role.Owner)
  addUser(@Body() userData: CreateUserDto) {
    return this.usersService.addUser(userData);
  }

  @Get('me')
  getMe(@CurrentUser('id') id: string) {
    return this.usersService.getById(id);
  }

  @Patch('me')
  updateMe(@CurrentUser('id') id: string, @Body() userData: UpdateUserDto) {
    return this.usersService.updateUserInformation(id, userData);
  }

  @Delete('me')
  deleteMe(@CurrentUser('id') id: string) {
    return this.usersService.removeUser(id);
  }

  @Get(':id')
  @Roles(Role.Admin, Role.Owner)
  getOneUser(@CurrentUser() actor: AuthenticatedUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.getVisibleById(actor, id);
  }

  @Delete(':id')
  @Roles(Role.Owner)
  removeUser(@Param('id', ParseUUIDPipe) id: string) {
    return this.usersService.removeUser(id);
  }

  @Patch(':id/role')
  @Roles(Role.Owner)
  updateRole(@Param('id', ParseUUIDPipe) id: string, @Body() { role }: UpdateRoleDto) {
    return this.usersService.updateRole(id, role);
  }
}
