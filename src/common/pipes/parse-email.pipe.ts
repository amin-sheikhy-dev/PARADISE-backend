import { PickType } from '@nestjs/swagger';
import { CreateUserDto } from '../../users/dto/create-user.dto.js';
import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

class EmailDto extends PickType(CreateUserDto, ['email']) {}

@Injectable()
export class ParseEmailPipe implements PipeTransform {
  async transform(value: unknown) {
    if (value === undefined || value === '') {
      return undefined;
    }

    const obj = plainToInstance(EmailDto, { email: value });
    const errors = await validate(obj);

    if (errors.length > 0) {
      throw new BadRequestException('email is not valid');
    }

    return obj.email;
  }
}
