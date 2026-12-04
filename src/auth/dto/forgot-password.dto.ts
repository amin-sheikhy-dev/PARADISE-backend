import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';

export class ForgotPasswordDto extends PickType(CreateUserDto, ['email']) {}
