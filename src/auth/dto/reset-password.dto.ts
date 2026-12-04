import { IsString, Matches } from 'class-validator';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';
import { Transform } from 'class-transformer';
import { ApiProperty, PickType } from '@nestjs/swagger';

export class ResetPasswordDto extends PickType(CreateUserDto, ['password']) {
  @ApiProperty({
    description: 'Password reset token received via email',
    example: 'a1b2c3d4e5f64e5f6b2c...',
  })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @Matches(/^[a-f0-9]{64}$/, { message: 'invalid reset token format' })
  @IsString()
  token: string;
}
