import { Length, Matches } from 'class-validator';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';
import { ApiProperty, PickType } from '@nestjs/swagger';

export class VerifyEmailDto extends PickType(CreateUserDto, ['email']) {
  @ApiProperty({
    description: 'for-digit email verification code',
    example: '8312',
    minLength: 4,
    maxLength: 4,
  })
  @Length(4, 4)
  @Matches(/^\d{4}$/, {
    message: 'code must contain exactly 4 digits',
  })
  code: string;
}
