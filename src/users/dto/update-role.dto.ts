import { IsIn } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { Role } from '../../common/decorators/roles.decorator.js';

export class UpdateRoleDto {
  @ApiProperty({
    description: 'New role to assign to the user. Owner role is not allowed.',
    enum: [Role.Admin, Role.User],
    example: Role.User,
  })
  @IsIn([Role.Admin, Role.User])
  role: Role.Admin | Role.User;
}
